import {
  AutoMovieGeometryHumanoidRomOperations as HumanRom,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMovieJointPose as Joint,
  IAutoMovieMotionHumanJoints as Joints,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IStanceKey } from "../human-stance/IStanceKey";
import type { IStanceTask } from "../human-stance/IStanceTask";
import { prepareStanceFit } from "../human-stance/prepareStanceFit";
import { prepareStanceJoints } from "../human-stance/prepareStanceJoints";
import { prepareStanceShin } from "../human-stance/prepareStanceShin";
import { prepareStanceSpan } from "../human-stance/prepareStanceSpan";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import { rigSite, type IRig } from "../performance/retainedRigs";
import { crawlGait } from "./crawlGait";
import { prepareFloorTransfer } from "./prepareFloorTransfer";

const zero = { x: 0, y: 0, z: 0 };

/** Solve the four supports once, then translate one fitted gait period. */
export function prepareCrawl(
  action: IHumanAction, part: Extract<IHumanAction.Part, { type: "crawl" | "crawlDown" }>,
  rig: IRig, placement: Frame, entered: readonly Joint[], times: ReadonlyMap<string, number>,
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { row } = action;
  const { interval, performer } = row;
  const fail = (reason: string) => motionFailure(
    "motion.crawl",
    "contact",
    row.action,
    "timed, reachable ground contacts",
    reason,
  );
  const gait = part.type === "crawl" ? part.props : undefined;
  const resolved = gait ? crawlGait(gait) : undefined;
  const up = gait?.chest === "up";
  const knees = resolved ? resolved.knees : true;
  const paired = resolved?.paired ?? false;
  const riseToStand = resolved?.riseToStand ?? false;
  const count = gait?.count ?? 0;
  const start = times.get(part.props.start);
  const down = times.get(
    part.type === "crawlDown" ? part.props.end : (part.props.settled ?? ""),
  );
  const end = times.get(part.props.end);
  const stop = times.get("end");
  const palms = part.type === "crawlDown" ? times.get(part.props.palms) : down;
  if (!rig.skeleton || !rig.resolve || start !== interval.start || down === undefined || end === undefined ||
      stop === undefined || palms === undefined || !(start < palms &&
        palms <= down) ||
      (gait && (!(down < end) || count < 1 || !Number.isSafeInteger(count) ||
        !(gait.lift > 0 &&
          Number.isFinite(gait.lift)))) || (riseToStand &&
          !(stop >
          end)))
    return fail("Supply a measured skeleton, ordered phases, positive cycle count and swing clearance.");
  if (part.type === "crawlDown" && part.props.posture === "prone" ||
      gait?.chest === "up" && (gait.backbend || gait.height !== undefined))
    return fail("A prone or prescribed arched pose needs its own support constraints.");
  const root = action.standingEntry ?? placement;
  if (root.rotation.x || root.rotation.z)
    return fail("Supply an upright ground reference for the entered heading.");
  const step = !gait
    ? zero
    : gait.chest === "up"
      ? V.scale(gait.to, 1 / count)
      : { x: 0, y: 0, z: gait.stride };
  if (
    gait &&
    (step.y !== 0 ||
    !(V.length(step) > 0 &&
    Number.isFinite(V.length(step))) ||
    (!up &&
    step.z <= 0))
  )
    return fail("Each stride must advance on the ground plane.");
  const stride = Q.rotateVector(root.rotation, step);
  const bones = rig.resolve({
    skeleton: rig.skeleton.id,
    root: null,
    joints: [],
  });
  const hip = rigSite(rig, bones, "hips")?.position;
  if (!hip) return fail("Missing pelvis.");
  const input = {
    row,
    root,
    rig,
    bones,
    joints: entered,
    times,
    entry: [],
    end,
    station: () => undefined,
  };
  const selected = new Set<Bone>();
  const tasks: IStanceTask[] = [];
  const feet: IStanceTask[] = [];
  const plantedEntry = row.entryBase === "standing" && (!knees || palms < down);
  const preferred: Joints.Angles = {};
  const floor = root.position.y;
  const world = Rigid.preparePoint(root);
  for (const side of ["left", "right"] as const) {
    const suffix = side === "left" ? "Left" : "Right";
    const shoulder = rigSite(rig, bones, side + "UpperArm")?.position;
    const thigh = rigSite(rig, bones, side + "UpperLeg")?.position;
    const knee = rigSite(rig, bones, side + "LowerLeg")?.position;
    const foot = rigSite(rig, bones, side + "Foot")?.position;
    if (!shoulder || !thigh || !knee || !foot)
      return fail("Missing limb origins.");
    if (plantedEntry || riseToStand) {
      const site = "sole" + suffix;
      const sole = rigSite(rig, bones, site);
      if (
        !sole ||
        !rig.sites.has("heel" + suffix) ||
        !rig.sites.has("toe" + suffix)
      )
        return fail("The standing transfer needs the heel, sole and toe.");
      selected.add(`${side}Foot`);
      feet.push({
        bearing: { site, part: `${side}Foot`, start, end: palms },
        target: {
          position: world({ ...sole.position, y: 0 }),
          rotation: Q.identity(),
        },
      });
    }
    // Project a horizontal trunk onto the entry heading. The bridge extends
    // the thigh behind the feet. Bisect extension and neutral for the bridge
    // shoulder seed so the projected solver starts away from its limit.
    const reach = up
      ? thigh.y - shoulder.y - V.distance(thigh, knee)
      : shoulder.y - thigh.y;
    preferred[`${side}UpperLeg`] = [up ? 0 : 90, 0, 0];
    preferred[`${side}LowerLeg`] = [90, 0, 0];
    preferred[`${side}UpperArm`] = [up ? -45 : 90, 0, 0];
    preferred[`${side}Hand`] = [-90, 0, 0];
    for (const palm of [true, false]) {
      const site = (palm ? "palm" : knees ? "knee" : "sole") + suffix;
      const socket = rig.sites.get(site);
      if (!socket) return fail("Missing support site " + site);
      for (
        let b: Bone | undefined = socket.bone;
        b && b !== "hips";
        b = rig.parents.get(b) ?? undefined
      )
        selected.add(b);
      const articulated = rig.sites.get("toe" + suffix)?.bone === side + "Toes";
      const shin = !palm && knees
        ? prepareStanceShin(rig, site, articulated)
        : undefined;
      if (!palm && knees && !shin)
        return fail("Missing measured shank exterior.");
      if (palm) {
        const thumb = rig.skeleton.bones.find(
          (b) => b.bone === side + "ThumbMetacarpal",
        );
        if (thumb) {
          const limit = Rom.readJointRomConstraint(
            thumb.bone,
            thumb.constraint,
          )?.flexion?.min;
          if (limit !== undefined && limit < 0) {
            selected.add(thumb.bone);
            preferred[thumb.bone] = [limit, 0, 0];
          }
        }
      }
      if (shin?.flexion) {
        const tuck = shin.flexion;
        selected.add(`${side}Foot`);
        selected.add(`${side}Toes`);
        preferred[`${side}LowerLeg`] = [tuck.knee, 0, 0];
        preferred[`${side}Foot`] = [tuck.ankle, 0, 0];
        preferred[`${side}Toes`] = [tuck.toe, 0, 0];
      }
      const position = (!palm && !knees && feet.at(-1)?.target?.position) ||
        world({ x: palm ? shoulder.x : foot.x, y: 0, z: palm ? reach : 0 });
      tasks.push({ bearing: { site, start: down, end,
        part: palm ? `${side}Hand` : knees ? `${side}LowerLeg` : `${side}Foot`,
        region: palm ? `palm${suffix}` : knees ? `knee${suffix}` : undefined },
        target: { position, rotation: Q.identity() }, shin });
    }
  }
  // Knees leave the feet unloaded. In an alternating foot gait each
  // stance endpoint is also a swing endpoint. Project the shared knots
  // into the unloaded range so interpolation cannot carry a loaded-only
  // angle across liftoff. Preserve stricter limits from the rig.
  const skeleton = rig.skeleton;
  const model = prepareStanceJoints(
    rig.human
      ? {
          joints: entered,
          rig: {
            ...rig,
            skeleton: {
              ...skeleton,
              bones: skeleton.bones.map((item) => {
                if (item.bone !== "leftFoot" && item.bone !== "rightFoot")
                  return item;
                const constraint = Rom.readJointRomConstraint(
                  item.bone,
                  item.constraint,
                );
                if (!constraint?.flexion) return item;
                const max = Math.min(
                  constraint.flexion.max,
                  HumanRom.ANKLE_DORSIFLEXION.unloaded,
                );
                return {
                  ...item,
                  constraint: {
                    ...constraint,
                    flexion: { ...constraint.flexion, max },
                  },
                };
              }),
            },
          },
        }
      : input,
    selected,
  );
  const fit = prepareStanceFit(input, model, floor);
  const seed = model.project(model.angles(up ? -90 : 90, 0, preferred, true));
  // Use the stance solver's keyframe seeds for the swing extrema and
  // planted handoff. Interior interpolation keeps its own continuation.
  const keyFit = (goals: readonly IStanceTask[], prior: readonly number[]) =>
    fit(
      goals,
      0,
      prior,
      prior,
      false,
      false,
      undefined,
      false,
      undefined,
      true,
    );
  const first = keyFit(tasks, seed);
  if (!first.accepted)
    return fail("Cannot settle at " + first.where + ", error " + first.miss + " m.");
  const entry: ITravelPose = {
    root: placement,
    joints: entered,
    limbs: {},
    velocity: null,
    angularVelocity: zero,
  };
  const settled: ITravelPose = {
    ...entry,
    root: first.root,
    joints: first.joints,
  };
  let residual = "";
  const prepare = prepareStanceSpan(
    rig,
    root,
    model,
    fit,
    Sampling.prepareMinimumJerk(),
    (reason) => {
      residual = " " + reason;
    },
  );
  let landing = settled;
  let landingAngles = first.x;
  let descend: ((second: number) => ITravelPose) | undefined;
  if (palms < down && interval.end > start) {
    const hands = tasks.filter((task) => task.bearing.part.endsWith("Hand"));
    const hit = keyFit(plantedEntry ? [...feet, ...hands] : hands, first.x);
    const place = Rigid.prepareCompose(hit.root);
    if (
      !hit.accepted ||
      tasks.some(({ shin }) => shin && shin.lowest(place(shin.read(hit.bones))) < floor)
    )
      return fail("The shank cannot clear the ground at palm contact.");
    landing = { ...entry, root: hit.root, joints: hit.joints };
    landingAngles = hit.x;
    if (interval.end > palms) {
      descend = prepare(
        { position: hit.root.position, second: palms, yaw: 0, x: hit.x },
        { position: first.root.position, second: down, yaw: 0, x: first.x }, hands);
      if (!descend)
        return fail("Cannot retain palm contact while lowering onto the knees." + residual);
    }
  }
  const lower = plantedEntry
    ? prepare(
        {
          position: placement.position,
          second: start,
          yaw: 0,
          x: model.angles(0, 0, {}, false),
        },
        {
          position: landing.root.position,
          second: palms,
          yaw: 0,
          x: landingAngles,
        },
        feet,
      )
    : prepareFloorTransfer(start, palms, entry, landing, hip);
  if (!lower)
    return fail("Cannot keep the entered feet planted until palm contact." + residual);
  const cycle = count ? (end - down) / count : 0;
  const spans: ((second: number) => ITravelPose)[] = [];
  const latter = (index: number) => paired
    ? index % 2 === 1
    : index === 1 || index === 2;
  if (gait && interval.end > down) {
    let prior: IStanceKey = {
      position: first.root.position,
      second: 0,
      yaw: 0,
      x: first.x,
    };
    for (const quarter of [1, 2, 3, 4]) {
      const goals = tasks.map((task, i) => {
        const v = latter(i)
          ? Math.max(0, quarter / 2 - 1)
          : Math.min(1, quarter / 2);
        const target = task.target!;
        const position = V.addScaled(target.position, stride, v);
        const moving = v === 0.5;
        return {
          ...task,
          moving,
          target: {
            ...target,
            position: moving ? { ...position, y: floor + gait.lift } : position,
          },
        };
      });
      const next = quarter === 4 ? first : keyFit(goals, prior.x);
      if (!next.accepted)
        return fail("Cannot reach " + next.where + ", error " + next.miss + " m.");
      const key = {
        x: next.x,
        second: cycle * quarter / 4,
        yaw: 0,
        position: quarter === 4
          ? V.add(first.root.position, stride)
          : next.root.position,
      };
      const span = prepare(
        prior,
        key,
        goals.filter((_, i) => latter(i) === (quarter <= 2)),
      );
      if (!span)
        return fail("Cannot maintain the planted pair through the swing." + residual);
      spans.push(span);
      prior = key;
    }
  }
  function translate(pose: ITravelPose, n: number): ITravelPose {
    return n
      ? {
          ...pose,
          root: {
            ...pose.root,
            position: V.addScaled(pose.root.position, stride, n),
          },
        }
      : pose;
  }
  const finish = translate(settled, count);
  const rise = riseToStand
    ? prepare(
        { position: first.root.position, second: end, yaw: 0, x: first.x },
        {
          position: root.position,
          second: stop,
          yaw: 0,
          x: model.angles(0, 0, {}, true),
        },
        feet,
      )
    : undefined;
  if (riseToStand && !rise)
    return fail("Cannot stand without sliding the last pair of footprints." + residual);
  const contacts: Reader.IContact[] = [];
  for (const { bearing } of feet) {
    const plant = (a: number, b: number) => {
      const until = Math.min(b, interval.end);
      if (until > a) contacts.push({ performer, action: row.action, part: bearing.part, start: a, end: until,
        kind: "plant", support: { kind: "ground", height: floor }, counterpart: null });
    };
    if (plantedEntry) plant(start, palms);
    if (rise) plant(end, stop);
  }
  const knots = palms === down ? [start, down] : [start, palms, down];
  for (const [i, task] of tasks.entries()) {
    const { part: limb, region } = task.bearing;
    const foot = limb.endsWith("Foot");
    function add(a: number, b: number): void {
      const until = Math.min(b, interval.end);
      if (a < until) contacts.push({ performer, action: row.action, part: limb, region, start: a, end: until,
        kind: foot ? "plant" : "bear", support: { kind: "ground", height: floor }, counterpart: null });
    }
    if (!gait) add(limb.endsWith("Hand") ? palms : down, interval.end);
    else for (let n = 0; n < count && down + n * cycle < interval.end; ++n) {
      const a = down + n * cycle;
      const b = down + (n + 0.5) * cycle;
      const c = n + 1 === count ? end : down + (n + 1) * cycle;
      if (latter(i)) add(a, b);
      else add(b, c);
      if (!i) knots.push(a + cycle / 4, b, b + cycle / 4, c);
    }
  }
  return {
    success: true,
    value: {
      contacts,
      knots,
      footfalls: [],
      at(second) {
        if (second <= palms) return lower(second);
        if (second < down && descend) return descend(second);
        if (second <= down || !gait) return settled;
        if (second >= end)
          return rise ? translate(rise(second), count) : finish;
        const index = Math.min(count - 1, Math.floor((second - down) / cycle));
        const t = second - (down + cycle * index);
        return translate(
          spans[Math.max(0, Math.min(3, Math.floor(4 * t / cycle)))]!(t),
          index,
        );
      },
    },
  };
}
