import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryPhysics as Geometry,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieHumanLimbGoal as Goal,
  IAutoMovieCompilerFinding,
  IAutoMoviePose,
  IAutoMovieResult,
  AutoMovieHumanLimb as Limb,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieMotionHumanPartSupport as Support,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { poseCurve } from "../human-action/poseCurve";
import { poseKeys } from "../human-action/poseKeys";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import { FOOT_BEARING } from "./FOOT_BEARING";
import type { IBearing } from "./IBearing";
import type { ISupportInput } from "./ISupportInput";
import type { ISupportTrack } from "./ISupportTrack";
import { lyingPatch } from "./lyingPatch";
import { prepareInversion } from "./prepareInversion";
import { prepareSupportBalanceModel } from "./prepareSupportBalanceModel";
import { sameAttitude } from "./sameAttitude";
import { supportFootSpeed } from "./supportFootSpeed";
import { supportPosture } from "./supportPosture";
import { supportSocket } from "./supportSocket";
import { supportSwing } from "./supportSwing";
import { supportTrajectory } from "./supportTrajectory";
import { supportVelocity } from "./supportVelocity";
import { supportWindows } from "./supportWindows";

export function prepareBearings(
  input: ISupportInput,
  props: Support<string>["props"],
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const rest: Sampling.IMinimumJerk | undefined = "minimumJerk" in props && props.minimumJerk
    ? Sampling.prepareMinimumJerk()
    : undefined;
  const { row, end, rig, root, times } = input;
  const { performer, action } = row;
  const start = row.interval.start;
  const fail = (
    field: string,
    reason: string,
    value: string | number = action,
    kind = "service",
  ) =>
    motionFailure(
      "motion.support",
      kind,
      value,
      "a supported posture on the action clock",
      reason,
      ["props", field],
    );
  // Offsets on the shared face are measured in the performer's heading.
  // A direct prop contact still uses the prop's own axes.
  const plan = supportWindows(rest ? { ...input, station(target) {
    const placed = input.station(target);
    if (placed && "type" in target && target.type === "proportional" &&
        (root.rotation.x || root.rotation.z || !sameAttitude(placed.frame.rotation, root.rotation))) return undefined;
    return placed;
  } } : input, props);
  if (!plan.success) return plan;
  const { bearings, boundaries, flights } = plan.value;
  const balance = props.balance === "free"
    ? undefined
    : prepareSupportBalanceModel(rig);
  const entry = new Map(input.joints.map((j) => [j.bone, j]));
  const authored = new Map<number, IKey>();
  const changes = new Set(boundaries);
  const flightTimes = new Set(flights.flatMap((f) => [f.start, f.end]));
  const landings = new Map(flights.map((f) => [f.end, f.start]));
  // On a standing entry whose preceding action exited with a forward/lateral
  // pelvic tilt (e.g. a pitched clean rest entering a snatch), measure authored
  // IBodyShape pitch/roll from the level standing heading frame rather than
  // stacking pitch on top of the entry tilt, while "entered" keys keep the
  // exact entry attitude.
  let levelRoot: Frame = root;
  let entryPitch: number = 0;
  let entryRoll: number = 0;
  if (
    row.entryBase === "standing" &&
    (root.rotation.x !== 0 ||
    root.rotation.z !== 0)
  ) {
    const forward = Q.rotateVector(root.rotation, { x: 0, y: 0, z: 1 });
    if (Math.hypot(forward.x, forward.z) > 0) {
      const levelRot = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
        V.heading(forward),
      );
      const rel = Q.multiply(Q.inverse(levelRot), root.rotation);
      const relFwd = Q.rotateVector(rel, { x: 0, y: 0, z: 1 });
      entryPitch = Math.atan2(-relFwd.y, relFwd.z) / Q.DEG2RAD;
      const unpitched = Q.multiply(
        Q.inverse(Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(entryPitch)),
        rel,
      );
      const relRight = Q.rotateVector(unpitched, { x: 1, y: 0, z: 0 });
      entryRoll = Math.atan2(relRight.y, relRight.x) / Q.DEG2RAD;
      levelRoot = { position: root.position, rotation: levelRot };
    }
  }
  let prior = -Infinity;
  let flightIndex = 0;
  for (const key of props.keys ?? []) {
    const second = times.get(key.time);
    if (
      second === undefined ||
      !(second > prior &&
      second >= start &&
      second <= end)
    )
      return fail("keys", "Unordered or missing posture instant.", key.time, "timing");
    while (flights[flightIndex] && flights[flightIndex]!.end < second)
      ++flightIndex;
    const flight = flights[flightIndex];
    const flying = flight !== undefined && second >= flight.start;
    if (flying && key.stop)
      return fail("flights", "The root cannot stop in flight.", key.time, "timing");
    const posture = supportPosture(key, entry, rig.parents, rig, !flying);
    if (!posture)
      return fail("keys", "The posture needs another fit or an unresolved joint.", key.time);
    if (key.posture === "entered" && (entryPitch !== 0 || entryRoll !== 0)) {
      posture.pitch = entryPitch;
      posture.roll =
        key.mirrored === true ? (entryRoll === 0 ? 0 : -entryRoll) : entryRoll;
    }
    authored.set(second, {
      time: key.time,
      second,
      stop: key.stop ?? (!flying && changes.has(second)),
      posture,
      position: root.position,
    });
    prior = second;
  }
  if (!(end >
    start))
    return fail("contacts", "A support track needs a positive interval.", end, "timing");
  const anchors = new Map(row.instants.map((a) => [a.filmSecond, a.name]));
  const first = supportPosture(
    { time: "start", posture: "entered" },
    entry,
    rig.parents,
  )!;
  if (entryPitch !== 0 || entryRoll !== 0) {
    first.pitch = entryPitch;
    first.roll = entryRoll;
  }
  const explicitStart = authored.has(start);
  if (!explicitStart) authored.set(start, { time: "start", second: start, stop: true,
    posture: first, position: root.position });
  const sorted = [...authored.values()].sort((a, b) => a.second - b.second);
  const turns = sorted.some(
    (key) => key.posture.pitch || key.posture.roll || key.posture.yaw,
  );
  if (!authored.has(end)) sorted.push({ time: "end", second: end, stop: true,
    posture: { ...sorted[sorted.length - 1]!.posture }, position: root.position });
  if (!rest && props.balance === "free" && props.ends === "standing" &&
      sorted.some((key) => Math.abs(key.posture.pitch) >= 90) &&
      sorted.every((key) => !key.posture.root.y) && boundaries.every((t) => authored.has(t)) &&
      bearings.some((b) => b.part.endsWith("Hand")) && bearings.some((b) => b.part.endsWith("Foot")) &&
      bearings.every((b) => !b.lift && (b.frame || b.start === start) &&
        (b.site.startsWith("sole") || b.site.startsWith("palm"))))
    return prepareInversion(input, bearings, sorted, flights);
  const instants = [
    ...row.instants,
    { name: "start", filmSecond: start },
    { name: "end", filmSecond: end },
  ];
  const selected = new Set<Bone>();
  for (const key of sorted)
    for (
    const bone of
    Object.keys(key.posture.joints) as Bone[]
  )
    selected.add(bone);
  function complete(keys: IKey[]): void {
    for (const key of keys) for (const bone of selected) {
      const base = AutoMovieHumanoidRestFrame[bone], joint = entry.get(bone);
      key.posture.joints[bone] ??= [joint?.flexion ?? base?.flexion?.neutral ?? 0,
        joint?.abduction ?? base?.abduction?.neutral ?? 0, joint?.twist ?? base?.twist?.neutral ?? 0];
    }
  }
  complete(sorted);
  const preferred = poseKeys(
    { instants },
    { keys: sorted, frame: "entry" },
    levelRoot,
    input.joints,
    selected,
    rest,
  );
  if (!preferred)
    return fail("keys", "The preferred posture could not be bound.");
  const preferredYaw = poseCurve(
    sorted.map((k) => ({
      second: k.second,
      value: k.posture.yaw,
      stop: k.stop,
    })),
    rest,
  );
  const preferredPitch = poseCurve(
    sorted.map((k) => ({
      second: k.second,
      value: k.posture.pitch,
      stop: k.stop,
    })),
    rest,
  );
  const preferredRoll = poseCurve(
    sorted.map((k) => ({
      second: k.second,
      value: k.posture.roll,
      stop: k.stop,
    })),
    rest,
  );
  const knots = new Set([...boundaries, ...authored.keys()]);
  const keys: IKey[] = [];
  const fits = new Map<Limb, NonNullable<ReturnType<typeof prepareLimbFit>>>();
  const holds = new Map<Limb, IHold[]>();
  const last = new Map<Limb, IBearing>();
  const contacts: Reader.IContact[] = [];
  const footfalls: Reader.IFootfall[] = [];
  const active = new Set<IBearing>();
  const trunk = bearings.filter((item) => !item.limb);
  const patches = new Map<IBearing, NonNullable<Reader.IContact["material"]>>();
  if (!turns && row.entryBase === "lying" && bearings.length === 1 && trunk[0]?.part === "back" &&
      trunk[0].start === start && !trunk[0].frame && sorted.every((key) => !key.posture.root.y)) {
    const ground = input.entry.find(
      (c) => c.part === "back" && c.kind === "lie",
    )?.support;
    if (ground?.kind === "ground" && !ground.frame && !ground.point) {
      const patch = lyingPatch(input, selected, ground.height ?? 0);
      if (patch) patches.set(trunk[0], patch);
    }
  }
  const incoming = new Map<number, Bone>();
  const poles = new Map<Limb, Vector>();
  const zero: Vector = { x: 0, y: 0, z: 0 };
  const entryHip = input.bones[Index.hips];
  if (!entryHip)
    return fail("keys", "Missing pelvis frame.", performer, "reference");
  const hip = Rigid.preparePoint(root)(entryHip.worldPosition);
  function preferredAt(second: number) {
    const sample = preferred!.read(second, false);
    const placed = sample.frame!;
    const joints = new Map(entry);
    for (const j of sample.joints) joints.set(j.bone, j);
    const pose: IAutoMoviePose = {
      skeleton: rig.skeleton!.id,
      root: null,
      joints: [...joints.values()],
    };
    const bones = sample.joints.length ? rig.resolve!(pose) : input.bones;
    const origin = V.subtract(
      hip,
      Q.rotateVector(placed.rotation, bones[Index.hips]!.worldPosition),
    );
    return {
      placed,
      pose,
      bones,
      origin,
      position: Rigid.preparePoint({
        position: origin,
        rotation: placed.rotation,
      }),
    };
  }
  let upcoming: ReturnType<typeof preferredAt> | undefined;
  let future = 0;
  let next = 0;
  let previousKey = -Infinity;
  for (const second of [...knots].sort((a, b) => a - b)) {
    for (const item of active) if (item.end < second) active.delete(item);
    while (next < bearings.length && bearings[next]!.start <= second)
      active.add(bearings[next++]!);
    const source = authored.get(second) ??
      (second === end ? sorted[sorted.length - 1] : undefined);
    const name = source?.time ?? anchors.get(second);
    if (!name)
      return fail("keys", "Missing support boundary.", second, "timing");
    const current = source && upcoming ? upcoming : preferredAt(second);
    if (source) {
      ++future;
      upcoming = undefined;
    }
    const { placed, origin, position } = current;
    let { pose, bones } = current;
    let pin: Vector | undefined;
    let sum: Vector = zero;
    let count = 0;
    const targets: Vector[] = [];
    for (const item of active) {
      const local = rigSite(rig, bones, item.site);
      if (!local)
        return fail("contacts", "Missing posed material site.", item.site, "reference");
      const actual = position(local.position);
      if (!item.frame) {
        const entered = second === start
          ? rigSite(rig, input.bones, item.site)
          : undefined;
        let destination = actual;
        const key = sorted[future];
        if (
          !source &&
          key &&
          key.second <= item.end &&
          authored.has(key.second)
        ) {
          upcoming ??= preferredAt(key.second);
          const site = rigSite(rig, upcoming.bones, item.site);
          if (!site)
            return fail("contacts", "Missing landing site.", item.site, "reference");
          destination = upcoming.position(site.position);
        }
        const point = entered
          ? Rigid.preparePoint(root)(entered.position)
          : { ...destination, y: root.position.y };
        const previous = item.inherited ??
          (entered &&
          input.entry.find((c) => c.part === item.part));
        const rotation = entered
          ? Q.multiply(Q.multiply(root.rotation, entered.rotation), {
              x: 0,
              y: 0,
              z: 1,
              w: 0,
            })
          : levelRoot.rotation;
        item.frame = { position: point, rotation };
        item.support = previous?.support ?? { kind: "ground", height: point.y };
      }
      const patch = patches.get(item)?.patch;
      if (patch?.length && item.support?.kind === "ground") {
        const y = item.support.height ?? 0;
        for (const point of patch) targets.push({ ...point, y });
      } else targets.push(item.frame.position);
      const delta = V.subtract(item.frame.position, actual);
      if (!item.limb) {
        if (pin && V.distance(pin, delta) > 0)
          return fail("contacts", "Independent trunk pins require a body solve.", item.site);
        pin = delta;
      } else {
        sum = V.add(sum, delta);
        ++count;
      }
    }
    // The translation minimizing the squared site errors is their mean.
    // An unarticulated trunk bearing fixes the translation instead.
    // A lifted posture moves about the entered pelvis. Cancelling that
    // displacement with the mean foot residual would erase the authored
    // height. Use the leg fits below to retain the two fixed ankles.
    const lift = source?.posture.root.y ?? 0;
    if (
      lift &&
      (pin ||
      active.size !== 2 ||
      [...active].some((b) => !b.part.endsWith("Foot")))
    )
      return fail("keys", "A lifted posture requires two measured foot supports.", name);
    let delta = lift
      ? { ...zero, y: lift }
      : (pin ?? (count ? V.scale(sum, 1 / count) : zero));
    // Ozz 744eb9d9 samples/foot_ik/sample_foot_ik.cc:257-286: intersect every
    // active leg's reach sphere with the vertical line through the preferred
    // root translation so wide stances lower the pelvis to a reachable height
    // while leaving already-reachable poses bit-identical.
    if (!lift && !pin) {
      interface ILegReach {
        readonly ankleGoal: Vector;
        readonly hipBase: Vector;
        readonly maxReach: number;
      }
      const legReaches: ILegReach[] = [];
      for (const item of active) {
        if (
          (item.limb !== "leftLeg" &&
          item.limb !== "rightLeg") ||
          !item.frame
        )
          continue;
        const side = item.limb === "leftLeg" ? "left" : "right";
        const footBone = `${side}Foot` as const;
        const upper = bones[Index[`${side}UpperLeg` as const]];
        const lower = bones[Index[`${side}LowerLeg` as const]];
        const foot = bones[Index[footBone]];
        const socket = supportSocket(rig, bones, footBone, item.site);
        if (!upper || !lower || !foot || !socket) continue;
        const goalRot = Q.multiply(item.frame.rotation, {
          x: 0,
          y: 0,
          z: 1,
          w: 0,
        });
        const ankleGoal = Rigid.prepareParent(socket)({
          position: item.frame.position,
          rotation: goalRot,
        }).position;
        const maxReach =
          V.distance(upper.worldPosition, lower.worldPosition) +
          V.distance(lower.worldPosition, foot.worldPosition);
        legReaches.push({
          ankleGoal,
          hipBase: position(upper.worldPosition),
          maxReach,
        });
      }
      if (legReaches.length > 0) {
        // Only engage reach-sphere projection when at least one planted leg
        // actually exceeds its two-bone reach at the preferred root translation.
        const stretched = legReaches.some((leg) => {
          const rx = leg.hipBase.x + delta.x - leg.ankleGoal.x;
          const ry = leg.hipBase.y + delta.y - leg.ankleGoal.y;
          const rz = leg.hipBase.z + delta.z - leg.ankleGoal.z;
          return Math.hypot(rx, ry, rz) > leg.maxReach;
        });
        if (stretched) {
          let dx = delta.x;
          let dy = delta.y;
          let dz = delta.z;
          // Stay 1e-6 of leg span inside the straight-leg singularity when
          // projecting a stretched stance so two-bone IK always has a
          // nondegenerate bend plane while unstretched poses stay untouched.
          const margin = 1 - 1e-6;
          // Project (dx, dz) onto the intersection of horizontal reach disks
          // only when the mean horizontal placement exceeds a leg's reach.
          for (let iter = 0; iter < 4; ++iter) {
            let moved = false;
            for (const leg of legReaches) {
              const rx = leg.hipBase.x + dx - leg.ankleGoal.x;
              const rz = leg.hipBase.z + dz - leg.ankleGoal.z;
              const horiz = Math.hypot(rx, rz);
              const rEff = leg.maxReach * margin;
              if (horiz > rEff && horiz > 0) {
                const scale = rEff / horiz;
                dx = leg.ankleGoal.x - leg.hipBase.x + rx * scale;
                dz = leg.ankleGoal.z - leg.hipBase.z + rz * scale;
                moved = true;
              }
            }
            if (!moved) break;
          }
          let maxDeltaY = Infinity;
          for (const leg of legReaches) {
            const rx = leg.hipBase.x + dx - leg.ankleGoal.x;
            const rz = leg.hipBase.z + dz - leg.ankleGoal.z;
            const horiz = Math.hypot(rx, rz);
            const rEff = leg.maxReach * margin;
            if (horiz <= rEff) {
              const verticalSpan = Math.sqrt(
                Math.max(0, (rEff - horiz) * (rEff + horiz)),
              );
              const upperY = leg.ankleGoal.y - leg.hipBase.y + verticalSpan;
              if (upperY < maxDeltaY) maxDeltaY = upperY;
            }
          }
          if (dy > maxDeltaY) dy = maxDeltaY;
          if (dx !== delta.x || dy !== delta.y || dz !== delta.z) {
            delta = { x: dx, y: dy, z: dz };
          }
        }
      }
    }
    const frame = { rotation: placed.rotation, position: V.add(origin, delta) };
    for (const item of active) {
      const limb = item.limb;
      if (!limb) continue;
      const side = limb === "leftLeg" || limb === "leftArm" ? "left" : "right";
      const leg = limb === "leftLeg" || limb === "rightLeg";
      const tip = leg ? `${side}Foot` as const : `${side}Hand` as const;
      const socket = supportSocket(rig, bones, tip, item.site);
      if (!socket)
        return fail("contacts", "Missing limb attachment.", item.site, "reference");
      if (!poles.has(limb)) {
        const proximal = input.bones[Index[leg
          ? `${side}UpperLeg` as const
          : `${side}UpperArm` as const]];
        const middle = input.bones[Index[leg
          ? `${side}LowerLeg` as const
          : `${side}LowerArm` as const]];
        const fit = prepareLimbFit(rig, limb);
        if (!proximal || !middle || !fit)
          return fail("contacts", "Missing articulated limb.", limb, "reference");
        const length = V.distance(proximal.worldPosition, middle.worldPosition);
        poles.set(
          limb,
          V.add(proximal.worldPosition, {
            x: 0,
            y: 0,
            z: leg ? length : -length,
          }),
        );
        fits.set(limb, fit);
      }
      const pole = poles.get(limb)!;
      if (!item.goal) {
        const target = item.frame!;
        const rotation = Q.multiply(target.rotation, {
          x: 0,
          y: 0,
          z: 1,
          w: 0,
        });
        const goal = Rigid.prepareParent(socket)({
          position: target.position,
          rotation,
        });
        item.goal = goal;
        item.socket = socket.position;
        const chain = holds.get(limb) ?? [];
        const preceding = last.get(limb);
        const flight = landings.get(item.start);
        const transfer = preceding &&
          flight !== preceding.end &&
          previousKey <= preceding.end;
        if (preceding && transfer) {
          const lift = rest ? item.lift : (preceding.lift ?? item.lift);
          if (lift === undefined)
            return fail("contacts", "A transfer needs an explicit lift or intermediate key.", limb);
          const swing = supportSwing(
            preceding.goal!,
            goal,
            preceding.end,
            item.start,
            lift,
            rest,
            undefined,
            leg,
          );
          if (!swing)
            return fail("contacts", "The swing cannot be represented.", limb, "range");
          knots.add(preceding.end + (item.start - preceding.end) / 2);
          chain.push({
            start: preceding.end,
            end: item.start,
            at(t, base) {
              const moving = swing(t).frame;
              return {
                point: moving.position,
                rotation: moving.rotation,
                bend: Rigid.preparePoint(base)(pole),
                reach: "exact",
                planted: false,
              };
            },
          });
        }
        chain.push({
          start: item.start,
          end: item.end,
          at(_t, base) {
            return {
              point: goal.position,
              rotation: goal.rotation,
              bend: Rigid.preparePoint(base)(pole),
              contact: socket.position,
              reach: "exact",
              planted: true,
            };
          },
        });
        holds.set(limb, chain);
        if (
          leg &&
          item.start > start &&
          item.start <= row.interval.end &&
          preceding?.end !== item.start
        ) {
          if (!transfer)
            incoming.set(footfalls.length, rig.sites.get(item.site)!.bone);
          footfalls.push({
            id: JSON.stringify([
              performer,
              action,
              row.occurrence.path,
              row.occurrence.iterations,
              "support",
              item.part,
              item.start,
            ]),
            performer,
            filmSecond: item.start,
            foot: `${side}Foot`,
            point: target.position,
            velocity: zero,
          });
        }
        last.set(limb, item);
      }
      const goal = holds.get(limb)!.at(-1)!.at(second, frame);
      const fit = fits.get(limb)!(frame, pose, bones, goal, action);
      if (!fit.success) return { ...fit, value: null };
      bones = fit.value.bones;
      pose = fit.value.pose;
    }
    if (
      props.balance !== "free" &&
      authored.has(second) &&
      (explicitStart ||
      second !== start) &&
      targets.length
    ) {
      // A sole station fixes a foot, not a point-sized load patch.
      // Match readSupport's bearing band on the final articulated bones.
      const world = Rigid.preparePoint(frame);
      for (const foot of active) {
        if (foot.support?.kind !== "ground" || !foot.site.startsWith("sole") || foot.support.point ||
            foot.support.frame?.rotation.x || foot.support.frame?.rotation.z) continue;
        const plane = foot.support.frame?.position.y ??
          foot.support.height ??
          0;
        const side = foot.part === "leftFoot" ? "Left" : "Right";
        const heel = rigSite(rig, bones, "heel" + side);
        const ball = rigSite(rig, bones, "ball" + side);
        const toe = rigSite(rig, bones, "toe" + side);
        if (!heel || !ball || !toe) continue;
        for (const socket of [heel, ball, toe]) {
          const point = world(socket.position);
          if (Math.abs(point.y - plane) <= FOOT_BEARING)
            targets.push({ ...point, y: plane });
        }
        // Include measured lateral sole contact vertices on the bearing plane,
        // matching prepareStanceFit's sole support patch.
        const soleSocket = rig.sites.get(foot.site);
        const solePlaced = soleSocket
          ? rigSite(rig, bones, foot.site)
          : undefined;
        const footShapes = soleSocket
          ? (rig.geometry ?? rig.segments ?? rig.profile)?.segments.find(
              (s) => s.bone === soleSocket.bone,
            )?.shapes
          : undefined;
        if (soleSocket && solePlaced && footShapes?.length) {
          const localSole = Rigid.prepareLocalPoint(soleSocket.frame);
          const soleWorld = Rigid.prepareCompose(frame)(solePlaced);
          for (const shape of footShapes) {
            const core = Geometry.modelSolidCore(shape);
            for (const p of core.points) {
              const localPt = localSole(p);
              if (Math.abs(localPt.y + core.radius) <= Film.FILM_REFINEMENT) {
                const offset = Q.rotateVector(soleWorld.rotation, {
                  x: localPt.x,
                  y: 0,
                  z: localPt.z,
                });
                if (Math.abs(offset.y) <= Film.FILM_REFINEMENT) {
                  targets.push({
                    x: soleWorld.position.x + offset.x,
                    y: plane,
                    z: soleWorld.position.z + offset.z,
                  });
                }
              }
            }
          }
        }
      }
      const evaluation = balance?.evaluate(
        frame,
        bones,
        targets,
        Film.FILM_REFINEMENT,
      );
      if (!evaluation || evaluation.status === "missingEvidence")
        return fail("balance", "Missing segment masses at a static key.", name);
      if (evaluation.status !== "supported") {
        const miss: number = evaluation.margin < 0 ? -evaluation.margin : 0;
        return fail("balance", `The fitted centre lies ${miss} m outside the support hull at ${name} ` +
          `(status ${evaluation.status}, support points ${targets.length}, contacts ${active.size}, material patches ${patches.size}).`, miss, "balance");
      }
    }
    const posture = source
      ? { ...source.posture, joints: { ...source.posture.joints } }
      : {
          ...first,
          yaw: preferredYaw.at(second, false).value,
          pitch: preferredPitch.at(second, false).value,
          roll: preferredRoll.at(second, false).value,
          joints: { ...first.joints },
        };
    for (const joint of pose.joints) {
      const { bone, flexion, abduction, twist } = joint;
      if (flexion === null || abduction === null || twist === null) continue;
      if (entry.get(bone) === joint) continue;
      posture.joints[bone] = [flexion, abduction, twist];
      selected.add(bone);
    }
    keys.push({
      time: name,
      second,
      position: Rigid.preparePoint(frame)(bones[Index.hips]!.worldPosition),
      posture,
      stop: source?.stop ?? !flightTimes.has(second),
    });
    if (authored.has(second)) previousKey = second;
  }
  complete(keys);
  const body = poseKeys(
    { instants },
    { keys, frame: "entry" },
    levelRoot,
    input.joints,
    selected,
    rest,
  );
  const path = supportTrajectory(keys, flights, rest);
  if (
    !body ||
    !path ||
    !(body.spin <=
    Number.MAX_VALUE) ||
    [...body.rates.values()].some((
    v,
  ) => !(v <= Number.MAX_VALUE))
  )
    return fail("flights", "Missing launch, absorption or representable pose rates.", action, "timing");
  for (const t of path.knots) knots.add(t);
  const relative = supportVelocity(rig);
  for (const item of bearings) contacts.push(item.inherited ? { ...item.inherited, end: item.end } : {
    performer, action, start: item.start, end: item.end, support: item.support!, counterpart: null,
    material: patches.get(item),
    part: item.part, region: item.region, kind: item.part === "seat" ? "seat" :
      item.part === "back" ? "lie" : item.part.endsWith("Foot") ? "plant" : "bear",
    socket: item.part.endsWith("Foot") && item.socket ? { type: "point", point: item.socket } : undefined,
  });
  function at(second: number, left: boolean): ITravelPose {
    const state = body!.read(second, left);
    const point = path!.at(second, left);
    const offset = Q.rotateVector(
      state.frame!.rotation,
      entryHip!.worldPosition,
    );
    const frame = {
      position: V.subtract(point.position, offset),
      rotation: state.frame!.rotation,
    };
    const limbs: ITravelPose["limbs"] = {};
    for (const [limb, chain] of holds) {
      let lo = 0, hi = chain.length;
      while (lo < hi) {
        const mid = Math.floor((lo + hi) / 2);
        const time = chain[mid]!.start;
        if (time < second || (time === second && !left)) lo = mid + 1;
        else hi = mid;
      }
      const item = chain[lo - 1];
      if (
        item &&
        (second < item.end ||
        (second === item.end &&
        (left ||
        second === end ||
        item.start === item.end)))
      )
        limbs[limb] = item.at(second, frame);
    }
    let velocity = V.subtract(
      point.velocity,
      V.cross(state.angularVelocity!, offset),
    );
    if (trunk.length) {
      let lo = 0, hi = trunk.length;
      while (lo < hi) {
        const mid = Math.floor((lo + hi) / 2);
        const time = trunk[mid]!.start;
        if (time < second || (time === second && !left)) lo = mid + 1;
        else hi = mid;
      }
      const pin = trunk[lo - 1];
      if (pin && (second < pin.end || (second === pin.end && left))) {
        const joints = new Map(entry);
        for (const j of state.joints) joints.set(j.bone, j);
        const bones = rig.resolve!({
          skeleton: rig.skeleton!.id,
          root: null,
          joints: [...joints.values()],
        });
        const local = rigSite(rig, bones, pin.site)!;
        const anchored = V.subtract(
          pin.frame!.position,
          Q.rotateVector(frame.rotation, local.position),
        );
        const correction = V.subtract(anchored, frame.position);
        frame.position = anchored;
        for (const goal of Object.values(limbs))
          goal.bend =
          V.add(goal.bend, correction);
        const motion = relative(
          rig.sites.get(pin.site)!.bone,
          pin.frame!.position,
          frame,
          state.angularVelocity!,
          bones,
          state.joints,
          body!.jointRates(second, left),
        );
        velocity = V.scale(motion, -1);
      }
    }
    return {
      root: frame,
      joints: state.joints,
      velocity,
      angularVelocity: state.angularVelocity!,
      limbs,
    };
  }
  for (const [i, carrier] of incoming) {
    const event = footfalls[i]!;
    const pose = at(event.filmSecond, true);
    const joints = new Map(entry);
    for (const j of pose.joints) joints.set(j.bone, j);
    const bones = rig.resolve!({
      skeleton: rig.skeleton!.id,
      root: null,
      joints: [...joints.values()],
    });
    const motion = relative(
      carrier,
      event.point,
      pose.root,
      pose.angularVelocity,
      bones,
      pose.joints,
      body.jointRates(event.filmSecond, true),
    );
    const velocity = V.add(pose.velocity!, motion);
    if (!(V.length(velocity) <= Number.MAX_VALUE))
      return fail("contacts", "Unrepresentable landing velocity.", event.filmSecond, "range");
    footfalls[i] = { ...event, velocity };
  }
  const ordered = [...knots].sort((a, b) => a - b);
  const footSpeed = !trunk.length && flights.length
    ? supportFootSpeed(input, ordered, flights, bearings, body, path)
    : undefined;
  return {
    success: true,
    value: {
      contacts,
      footfalls,
      knots: ordered,
      airborne: flights,
      footSpeed,
      at,
    },
  };
}

interface IKey {
  time: string;
  second: number;
  stop: boolean;
  posture: NonNullable<ReturnType<typeof supportPosture>>;
  position: Vector;
}

interface IHold {
  start: number;
  end: number;
  at(second: number, root: Frame): Goal;
}
