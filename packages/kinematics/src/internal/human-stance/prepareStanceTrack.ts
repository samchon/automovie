import {
  AutoMovieGeometryMath as Geometry,
  AutoMovieGeometryFilmToleranceOperations as GeometryFilm,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMovieMotionHumanJoints as Joints,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieMotionHumanPartSupport as Support,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { segmentSocket } from "../human-goals/segmentSocket";
import { digitChains } from "../human-hand/digitChains";
import { handPreset } from "../human-hand/handPreset";
import { FOOT_BEARING } from "../human-support/FOOT_BEARING";
import type { IBearing } from "../human-support/IBearing";
import type { ISupportInput } from "../human-support/ISupportInput";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import { supportPosture } from "../human-support/supportPosture";
import { supportSite } from "../human-support/supportSite";
import { supportSwing } from "../human-support/supportSwing";
import { supportWindows } from "../human-support/supportWindows";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import { rigSite, type IRig } from "../performance/retainedRigs";
import type { IStanceKey } from "./IStanceKey";
import type { IStanceTask } from "./IStanceTask";
import { prepareCrossingSwing } from "./prepareCrossingSwing";
import { prepareKneelStep } from "./prepareKneelStep";
import { prepareStanceFit } from "./prepareStanceFit";
import { prepareStanceJoints } from "./prepareStanceJoints";
import { prepareStanceShin } from "./prepareStanceShin";
import { prepareStanceSpan } from "./prepareStanceSpan";

export function prepareStanceTrack(
  input: ISupportInput, props: Support<string>["props"], history: readonly Reader.IContact[],
  stageEntry = false,
): Result {
  const { row, rig, times, root, bones } = input;
  const { performer, action } = row;
  const start = row.interval.start;
  const fail = (
    kind: string,
    value: string | number,
    reason: string,
    where: string | number,
  ): Result =>
    motionFailure(
      "motion.stanceSupport",
      kind,
      value,
      "simultaneously fitted material bearings",
      reason,
      ["props", "contacts", where],
    );
  const { selfContacts, ...external } = props;
  const plan = supportWindows(input, external, true);
  if (!plan.success) return plan;
  const { bearings, boundaries } = plan.value;
  const profile = rig.segments ?? rig.profile;
  const equilibrium = props.balance !== "free";
  if (equilibrium && (!profile?.segments.length || !(profile.mass > 0 &&
    profile.mass <= Number.MAX_VALUE) ||
      profile.segments.some((s) => !Object.hasOwn(Index, s.bone) || !bones[Index[s.bone as Bone]])))
    return fail("reference", performer, "Missing segment mass or carrier for static balance.", "balance");
  // A seated root need not be at floor level. Recover the supporting floor
  // of the preceding approach from the performed foot windows.
  let prior: Reader.IContact | undefined;
  for (let i = history.length - 1; i >= 0; --i) {
    const c = history[i]!;
    if (c.performer === performer && c.start < start && c.support.kind === "ground" &&
        ((c.kind === "plant" &&
          (c.part === "leftFoot" ||
          c.part === "rightFoot")) ||
          (c.kind === "bear" &&
            (c.region === "kneeLeft" ||
            c.region === "kneeRight")))) {
      prior = c;
      break;
    }
  }
  const floor = prior?.support.kind === "ground" && row.entryBase !== "standing"
    ? (prior.support.frame?.position.y ?? prior.support.height ?? 0)
    : root.position.y;
  const selected = new Set<Bone>();
  const world = Rigid.prepareCompose(root);
  const events = new Set(boundaries);
  const entry = new Map(input.joints.map((j) => [j.bone, j]));
  const keys = new Map<number, NonNullable<ReturnType<typeof supportPosture>>>();
  const rest = Sampling.prepareMinimumJerk();
  const apex = new Map<number, { from: IBearing; to: IBearing }[]>();
  const departures = new Map<IBearing, IBearing>();
  const launches = new Map<IBearing, NonNullable<IBearing["frame"]>>();
  const last = new Map<string, IBearing>();
  const shins = new Map<string, NonNullable<IStanceTask["shin"]>>();
  const floorKnees = new Map<IBearing, IStanceTask>();
  const materials = new Map<IBearing, Reader.IContact["material"]>();
  const relative: IStanceTask[] = [];
  const braces: { task: IStanceTask; approach: IStanceTask; open: Joints.Angles }[] = [];
  const contacts: Reader.IContact[] = [];
  for (const [i, goal] of (selfContacts ?? []).entries()) {
    const { effector, on } = goal;
    const a = times.get(goal.start), b = times.get(goal.end);
    const site = supportSite(effector);
    if (a === undefined || b === undefined || !(start <= a &&
      a <= b &&
      b <= input.end) ||
        !site || "point" in effector && effector.point === "wrist" ||
        !("type" in
          on) || !(on.type === "site" && (on.entity ??
          performer) === performer ||
          on.type === "place" && on.name === "segmentSkin" && (on.entity ??
            performer) === performer &&
          effector.type === "hand"))
      return motionFailure("motion.stanceSupport", "service", i, "a timed contact with a measured body site",
        "The relative limb goal cannot be resolved.", ["props", "selfContacts", i]);
    const brace = on.type === "place"
      ? segmentSocket(rig, on, action)
      : undefined;
    if (brace && !brace.success) return brace;
    const target = on.type === "site" ? rig.sites.get(on.site) : brace?.value;
    const source = rig.sites.get(site);
    if (
      !target ||
      !source ||
      !bones[Index[source.bone]] ||
      !bones[Index[target.bone]]
    )
      return motionFailure("motion.stanceSupport", "reference", i, "two measured sites",
        "The relative limb goal lacks a carrier.", ["props", "selfContacts", i]);
    for (const socket of [source, target])
      for (
        let bone: Bone | null = socket.bone;
        bone && bone !== "hips";
        bone = rig.parents.get(bone) ?? null
      )
        selected.add(bone);
    const part = effector.type === "foot"
      ? `${effector.side}Foot` as const
      : `${effector.side}Hand` as const;
    const contact: IStanceTask = {
      bearing: { site, part, start: a, end: b },
      relative: target,
      tangent: brace ? "relative" : undefined,
    };
    relative.push(contact);
    if (brace && effector.type === "hand") {
      const { side } = effector;
      const open = handPreset(digitChains(side), "flat");
      const thumb = rig.skeleton?.bones.find(
        (b) => b.bone === side + "ThumbMetacarpal",
      );
      // THUMB_BASE: the anatomical rest thumb lies on the palmar side
      // of the metacarpal plane. Retroposition clears it for a flat brace.
      if (thumb) {
        const limit = (rig.human
          ? Rom.readJointRomConstraint(thumb.bone, thumb.constraint)
          : thumb.constraint)?.flexion?.min;
        if (limit !== undefined && limit < 0) open[thumb.bone] = [limit, 0, 0];
      }
      // Sweep the hand around the outside of its thigh, with a hand
      // length of room above the skin to extend the fingers.
      const hand = rig.measures!.get("hand")!;
      const position = V.add(target.frame.position, {
        x: side === "left" ? hand / 2 : -hand / 2,
        y: 0,
        z: hand,
      });
      braces.push({
        task: contact,
        open,
        approach: {
          bearing: contact.bearing,
          moving: true,
          relative: { bone: target.bone, frame: { ...target.frame, position } },
        },
      });
    }
    events.add(a).add(b);
    if (goal.role !== "pose") contacts.push({
      performer, action, counterpart: performer, part, start: a, end: b, kind: "bear",
      support: { kind: "person", subject: performer, type: "bone", bone: target.bone },
    });
  }
  const tangents = new Map<IBearing, IStanceTask["tangent"]>();
  const task = (bearing: IBearing): IStanceTask =>
    floorKnees.get(bearing) ??
      { bearing, target: bearing.frame, tangent: tangents.get(bearing) };
  const tucked = new Set<IBearing>();
  const swings = new Map<number, (
    progress: number,
    end?: { root: ITravelPose["root"]; bones: ReturnType<NonNullable<IRig["resolve"]>> },
  ) => IStanceTask>();
  const top = input.crossing &&
    bearings.find((b) => b.part.endsWith("Hand") && b.frame)?.frame?.position.y;
  const lunges = new Map<number, Joints.Angles>();
  for (const knee of bearings) {
    if (!knee.part.endsWith("LowerLeg") || knee.frame) continue;
    const side = knee.part === "leftLowerLeg" ? "left" : "right";
    const toe = bearings.find((b) => b.part === side + "Foot" && b.site.startsWith("toe") &&
      b.start <= knee.start && b.end >= knee.end && !b.frame);
    if (!toe) continue;
    tucked.add(knee);
    const key = knee.site + "/toe";
    const shin = shins.get(key) ?? prepareStanceShin(rig, knee.site, true);
    if (!shin?.flexion)
      return fail("reference", side, "Missing articulated toe or shin surface.", knee.site);
    shins.set(key, shin);
    if (row.entryBase !== "standing" || toe.start === start) continue;
    const step = prepareKneelStep(input, side, shin.flexion);
    if (!step)
      return fail("reach", side, "The supporting leg cannot span the kneeling step.", knee.site);
    const point = Rigid.preparePoint(root)(step.target);
    toe.frame = { position: { ...point, y: floor }, rotation: Q.identity() };
    toe.support = { kind: "ground", height: floor };
    toe.lift ??= step.lift;
    const returnFoot = bearings.find(
      (b) => b.part === toe.part && b.start > toe.end,
    );
    if (returnFoot) returnFoot.lift ??= step.lift;
    if (toe.start < knee.start) lunges.set(toe.start, step.step);
    if (toe.end > knee.end) lunges.set(toe.end, step.step);
  }
  for (const [i, item] of bearings.entries()) {
    if (item.grip && !item.round && item.frame)
      tangents.set(item, Q.rotateVector(item.frame.rotation, { x: 0, y: 0, z: 1 }));
    const site = rig.sites.get(item.site);
    if (
      !site ||
      !bones[Index[site.bone]] ||
      (item.part.endsWith("LowerLeg") &&
      site.bone !== item.part)
    )
      return fail("reference", item.site, "The measured surface is not on its articulated carrier.", i);
    for (
      let bone: Bone | null = site.bone;
      bone && bone !== "hips";
      bone = rig.parents.get(bone) ?? null
    )
      selected.add(bone);
    if (item.part === "leftFoot" || item.part === "rightFoot") {
      const suffix = item.part === "leftFoot" ? "Left" : "Right";
      for (const name of ["heel" + suffix, "toe" + suffix])
        if (!rigSite(rig, bones, name))
          return fail("reference", name, "Missing sole measurement.", i);
      // A plant that holds through an entered posture must already be
      // there at touchdown. The foot cannot slide during recovery.
      if (item.start > start && !item.frame && row.entryBase === "standing") {
        const returns = props.keys?.some((key) => {
          const t = times.get(key.time);
          return key.posture === "entered" && t !== undefined && item.start <= t && t <= item.end;
        });
        if (returns) {
          const placed = world(rigSite(rig, bones, item.site)!);
          if (tucked.size && item.site.startsWith("sole"))
            tangents.set(item, Q.rotateVector(placed.rotation, { x: 0, y: 0, z: 1 }));
          item.frame =
            { position: { ...placed.position, y: floor }, rotation: Q.identity() };
          item.support = { kind: "ground", height: floor };
        }
      }
    }
    const previous = item.start === start
      ? input.entry.find(
          (c) => c.part === item.part && c.region === item.region,
        )
      : undefined;
    const support = item.support ?? previous?.support;
    if (
      item.part.endsWith("LowerLeg") &&
      (!support ||
      support.kind === "ground")
    ) {
      const key = tucked.has(item) ? item.site + "/toe" : item.site;
      const shin = shins.get(key) ?? prepareStanceShin(rig, item.site);
      if (!shin)
        return fail("reference", item.site, "Missing measured lower-leg solids for a floor knee.", i);
      shins.set(key, shin);
      if (!stageEntry && item.start === start && !item.frame) {
        const placed = world(shin.read(bones));
        const y = support?.frame?.position.y ?? support?.height ?? floor;
        item.frame =
          { position: { ...placed.position, y }, rotation: Q.identity() };
      }
      if (item.frame && (item.frame.rotation.x || item.frame.rotation.z))
        return fail("service", item.site, "A floor knee requires a horizontal plane.", i);
      floorKnees.set(item, { bearing: item, target: item.frame, shin });
    } else if (!stageEntry && item.start === start) {
      const placed = world(rigSite(rig, bones, item.site)!);
      if (tucked.size && item.site.startsWith("sole") && !item.frame)
        tangents.set(item, Q.rotateVector(placed.rotation, { x: 0, y: 0, z: 1 }));
      item.frame ??= { position: placed.position, rotation: Q.identity() };
      item.support ??=
        previous?.support ?? { kind: "ground", height: placed.position.y };
    }
    if (
      top !== undefined &&
      item.lift === undefined &&
      item.part.endsWith("Foot")
    ) {
      const departure = last.get(item.part);
      if (departure && departure.end < item.start) {
        const swing = prepareCrossingSwing(
          input,
          departure,
          item,
          top,
          rest,
          bearings,
        );
        if (swing) swings.set(item.start, swing);
      }
    }
    if (
      item.lift !== undefined &&
      (item.start !== start ||
      last.has(item.part))
    ) {
      const from = last.get(item.part);
      if (!from)
        return fail("support", item.site, "Missing step departure.", i);
      const instant = row.instants.find((a) => /^lift\d+$/.test(a.name) &&
        a.filmSecond > from.end && a.filmSecond < item.start)?.filmSecond ??
        from.end + (item.start - from.end) / 2;
      if (!(from.end < instant && instant < item.start))
        return fail("timing", item.site, "The step has no representable apex.", i);
      const list = apex.get(instant) ?? [];
      list.push({ from, to: item });
      if (from.site !== item.site) departures.set(from, item);
      apex.set(instant, list);
      events.add(instant);
    }
    last.set(item.part, item);
  }
  const constrained = new Map<number, NonNullable<typeof props.keys>[number]>();
  for (const key of props.keys ?? []) {
    const second = times.get(key.time);
    const { angles, centre, ...base } = key;
    // A performance profile carries no body sex. A sex-indexed distance
    // therefore leaves the centre free under IFitCentre.
    if (centre && "novice" in centre.behind)
      return fail("service", key.time, "The centre needs a resolved performer distance.", key.time);
    const posture = supportPosture(base, entry, rig.parents, rig);
    if (second === undefined || !posture || keys.has(second))
      return fail("reference", key.time, "A posture or its placed instant cannot be resolved.", key.time);
    for (const bone of Object.keys(posture.joints) as Bone[])
      selected.add(bone);
    for (const angle of angles ?? []) {
      const degrees = angle.degrees;
      const min = degrees.type === "exact" ? degrees.value : degrees.minimum;
      const max = degrees.type === "exact" ? degrees.value : degrees.maximum;
      if (!(0 < min && min <= max && max < 180))
        return fail("range", key.time, "Included angles must lie strictly between zero and 180 degrees.", key.time);
      for (const landmark of angle.points) for (const point of landmark) {
        if (!bones[Index[point.bone]])
          return fail("reference", point.bone, "Missing landmark carrier.", key.time);
        for (
          let bone: Bone | null = point.bone;
          bone && bone !== "hips";
          bone = rig.parents.get(bone) ?? null
        )
          selected.add(bone);
      }
    }
    if (angles?.length) constrained.set(second, key);
    keys.set(second, posture);
    events.add(second);
  }
  // A floor palm that stays through an elevated toe support must be
  // placed for the extended pose, before fitting the initial crouch.
  // Project the straight shoulder-to-foot span onto the floor with the
  // shoulder one arm above the palm. All four pins are checked by fit.
  for (const hand of bearings) {
    if (hand.frame || (hand.part !== "leftHand" &&
      hand.part !== "rightHand"))
      continue;
    const side = hand.part === "leftHand" ? "left" : "right";
    const toe = bearings.find((b) => b.part === side + "Foot" && b.site.startsWith("toe") && b.frame &&
      b.start > hand.start && b.frame.position.y > floor && b.end <= hand.end);
    if (
      !toe?.frame ||
      ![...keys.keys()].some((t) => toe.start <= t && t <= toe.end)
    )
      continue;
    const shoulder = bones[Index[`${side}UpperArm` as const]];
    const elbow = bones[Index[`${side}LowerArm` as const]];
    const wrist = bones[Index[`${side}Hand` as const]];
    const foot = rigSite(rig, bones, toe.site);
    if (!shoulder || !elbow || !wrist || !foot)
      return fail("reference", hand.site, "Missing support chain.", hand.site);
    const arm: number = V.distance(shoulder.worldPosition, elbow.worldPosition) +
      V.distance(elbow.worldPosition, wrist.worldPosition);
    const height: number = shoulder.worldPosition.y - foot.position.y;
    const ratio: number = (floor + arm - toe.frame.position.y) / height;
    if (!(height > 0 && Math.abs(ratio) <= 1)) continue;
    const reach: number = height * Math.sqrt((1 - ratio) * (1 + ratio));
    const position = V.add(
      toe.frame.position,
      Q.rotateVector(root.rotation, {
        x: shoulder.worldPosition.x - foot.position.x,
        y: 0,
        z: reach,
      }),
    );
    if (!Number.isFinite(V.length(position)))
      return fail("range", hand.site, "Unrepresentable floor reach.", hand.site);
    hand.frame =
      { position: { ...position, y: floor }, rotation: Q.identity() };
    hand.support = { kind: "ground", height: floor };
  }
  // The opposed thumb can project below a planted palm; keep its own joint
  // limits active when clearing a measured top, while extending the four
  // curled rest fingers flat across the crossing bearing window.
  const thumbs = new Map<string, { bone: Bone; limit: number }>();
  const crossingPalms: { start: number; end: number; open: Joints.Angles }[] = [];
  const flatDigits = new Map<Bone, readonly [number, number, number]>();
  if (input.crossing) for (const bearing of bearings) {
    const { part } = bearing;
    if (part !== "leftHand" && part !== "rightHand") continue;
    const side = part === "leftHand" ? "left" : "right";
    const prefix = side === "left" ? "leftThumb" : "rightThumb";
    for (const bone of rig.parents.keys())
      if (bone.startsWith(prefix)) selected.add(bone);
    const thumb = rig.skeleton?.bones.find(
      (b) => b.bone === prefix + "Metacarpal",
    );
    if (thumb) {
      const limit = (rig.human
        ? Rom.readJointRomConstraint(thumb.bone, thumb.constraint)
        : thumb.constraint)?.flexion?.min;
      if (limit !== undefined && limit < 0)
        thumbs.set(part, { bone: thumb.bone, limit });
    }
    const preset = handPreset(digitChains(side), "flat");
    const open: Joints.Angles = {};
    for (const bone of Object.keys(preset) as Bone[]) {
      if (bone.startsWith(prefix) || !rig.parents.has(bone)) continue;
      const axes = preset[bone]!;
      open[bone] = axes;
      flatDigits.set(bone, [axes[0] ?? 0, axes[1] ?? 0, axes[2] ?? 0]);
    }
    if (Object.keys(open).length)
      crossingPalms.push({ start: bearing.start, end: bearing.end, open });
  }
  if (equilibrium) {
    for (const bone of ["spine", "chest"] as const) {
      if (rig.parents.has(bone) && bones[Index[bone]]) selected.add(bone);
    }
  }
  const stanceJoints = flatDigits.size
    ? input.joints.map((joint) => {
        const axes = flatDigits.get(joint.bone);
        return axes
          ? {
              bone: joint.bone,
              flexion: axes[0],
              abduction: axes[1],
              twist: axes[2],
            }
          : joint;
      })
    : input.joints;
  const model = prepareStanceJoints({ rig, joints: stanceJoints }, selected);
  const fit = prepareStanceFit(input, model, floor);
  let discontinuity = "";
  const span = prepareStanceSpan(rig, root, model, fit, rest, (reason) => {
    discontinuity = " " + reason;
  });
  const knots = [...events].sort((a, b) => a - b);
  const spans: ((second: number) => ITravelPose)[] = [];
  const footfalls: Reader.IFootfall[] = [];
  const neutral: Joints.Angles = {};
  const seat = bearings.find((item) => item.part === "seat" && item.frame);
  const seatedHeading = seat?.frame && V.heading(Rigid.prepareLocalDirection(root)(
    Q.rotateVector(seat.frame.rotation, { x: 0, y: 0, z: 1 })));
  let previous: IStanceKey | undefined;
  let lastFit: { desired: number[]; tasks: IStanceTask[]; solved: ReturnType<typeof fit> } | undefined;
  for (const second of knots) {
    const held = bearings.filter(
      (item) => item.start <= second && second <= item.end,
    );
    const posture = keys.get(second);
    // A seated turn finishes once the outgoing floor pivot releases.
    const aligned = seat &&
      held.includes(seat) &&
      !held.some((item) => item.pivot);
    const heading = posture?.yaw ??
      (aligned ? seatedHeading : undefined) ??
      previous?.yaw ??
      0;
    const standing = second === input.end &&
      props.ends === "standing" &&
      held.every((
      b,
    ) => b.part.endsWith("Foot"));
    const preferred = model.angles(
      posture?.pitch ?? 0,
      posture?.roll ?? 0,
      posture?.joints ?? lunges.get(second) ?? neutral,
      standing && !tucked.size,
    );
    for (const [part, thumb] of thumbs) if (held.some((b) => b.part === part)) {
      const link = model.links.find((item) => item.bone === thumb.bone);
      if (link?.active[0] === "flexion") preferred[link.from] = thumb.limit;
    }
    const tasks = held.map(task);
    for (const { shin } of tasks) {
      if (!shin?.flexion) continue;
      const { side, knee, ankle, toe } = shin.flexion;
      for (const { bone, from, active } of model.links) {
        if (active[0] !== "flexion") continue;
        if (bone === side + "LowerLeg") preferred[from] = knee;
        if (bone === side + "Foot") preferred[from] = ankle;
        if (bone === side + "Toes") preferred[from] = toe;
        if (bone === (side === "left" ? "rightUpperLeg" : "leftUpperLeg") &&
            !held.some((b) => b.part === (side === "left" ? "rightLowerLeg" : "leftLowerLeg"))) {
          preferred[from] = 90;
          const lower = model.links.find(
            (l) => l.bone === (side === "left" ? "rightLowerLeg" : "leftLowerLeg"),
          );
          if (lower?.active[0] === "flexion") preferred[lower.from] = 90;
        }
      }
    }
    for (const item of relative)
      if (item.bearing.start <= second && second <= item.bearing.end)
        tasks.push(item);
    for (const { from, to } of apex.get(second) ?? []) {
      if (!from.frame)
        return fail("support", from.site, "Missing step departure.", second);
      // A different material site lands where its new posture meets
      // the floor. The old sole pin cannot also locate a toe or heel.
      if (to.site === from.site && !to.frame) {
        to.frame = from.frame;
        to.support = from.support;
      }
      const launch = launches.get(from) ?? from.frame;
      if (
        tucked.size &&
        to.frame &&
        (from.site.startsWith("toe") ||
        to.site.startsWith("toe"))
      ) {
        // Follow the same material toe on both swings. Rise clear of
        // the bearing band before horizontal travel and reverse on return.
        const tip = from.site.startsWith("toe") ? from : to;
        const entered = world(rigSite(rig, bones, tip.site)!);
        const landed = tip.frame!;
        const lift = to.lift!;
        const wait = (FOOT_BEARING + GeometryFilm.FILM_SLIP) / lift;
        if (!(wait <
          1))
          return fail("range", tip.site, "The foot cannot clear its bearing band.", second);
        const reverse = tip === from;
        const path = (u: number, landing?: Vector): IStanceTask => {
          const p = reverse ? 1 - u : u;
          const t = Math.max(0, Math.min(1, (p - wait / 2) / (1 - wait)));
          const origin = landing ?? entered.position;
          const position = V.addScaled(
            origin,
            V.subtract(landed.position, origin),
            rest.share(t),
          );
          position.y += 4 * lift * p * (1 - p);
          return {
            bearing: tip,
            target: { position, rotation: landed.rotation },
            moving: true,
            ...(p <= 0.5 && !landing ? { tangent: Q.rotateVector(entered.rotation, { x: 0, y: 0, z: 1 }) } : {}),
          };
        };
        const apexTask = path(0.5);
        tasks.push(apexTask);
        swings.set(second, (u) => path(u / 2));
        swings.set(to.start, (u, settled) => {
          if (!reverse || !settled) return path((u + 1) / 2);
          const actualEnd = Rigid.preparePoint(settled.root)(
            rigSite(rig, settled.bones, tip.site)!.position,
          );
          const base = path((u + 1) / 2, actualEnd);
          const baseMid = path(0.5, actualEnd).target!.position;
          const drift = V.subtract(apexTask.target!.position, baseMid);
          return {
            ...base,
            target: {
              ...base.target!,
              position: V.addScaled(base.target!.position, drift, 1 - u),
            },
          };
        });
        continue;
      }
      const swing = supportSwing(
        launch,
        to.frame ?? launch,
        from.end,
        to.start,
        to.lift!,
        rest,
        undefined,
        to.part.endsWith("Foot"),
      );
      if (!swing)
        return fail("range", to.site, "The step cannot clear its endpoints.", second);
      const mid = from.end + (to.start - from.end) / 2;
      tasks.push({ bearing: to, target: swing(mid).frame, moving: true });
    }
    if (!held.length)
      return fail("support", second, "No bearing at the support boundary.", second);
    // A newly spawned unposed performer can be staged directly on explicit
    // stations. A preceding pose or bearing must already meet its entry pins.
    const staged = stageEntry || second === start && start === 0 && !input.entry.length && !input.joints.length &&
      props.contacts?.every((c) => c.target && !c.start && !c.end);
    // A settled brace is a hold until release. Reuse only identical
    // material pins, postures and headings, never a moving apex.
    const angles = constrained.get(second)?.angles;
    const repeated = !angles && lastFit && previous?.yaw === heading &&
      tasks.length === lastFit.tasks.length && tasks.every((t, i) => {
        const prior = lastFit!.tasks[i]!;
        return !t.moving && t.bearing === prior.bearing && t.target === prior.target && t.relative === prior.relative;
      }) && preferred.every((v, i) => v === lastFit!.desired[i]);
    const swivelling = !!seat &&
      held.includes(seat) &&
      held.some((item) => item.pivot);
    const pivot = (!!input.crossing || swivelling) && !posture && !standing;
    let solved: ReturnType<typeof fit> = repeated
      ? lastFit!.solved
      : fit(
          tasks,
          heading,
          preferred,
          previous?.x ?? preferred,
          second === start && !staged,
          equilibrium,
          undefined,
          pivot,
          angles,
          true,
        );
    if (!solved.accepted && pivot && input.crossing && previous) {
      // A foot landing beyond the rim can require the pelvis to open
      // sideways. Bisect the entered stance and the new foot baseline
      // so neither hip must supply the entire turn.
      const left = held.find((b) => b.part === "leftFoot")?.frame?.position;
      const right = held.find((b) => b.part === "rightFoot")?.frame?.position;
      if (left && right && left.y !== right.y) {
        const d = Rigid.prepareLocalDirection(root)(V.subtract(left, right));
        const angle = Math.atan2(-d.z, d.x) / Q.DEG2RAD;
        const alternate = fit(
          tasks,
          angle / 2,
          preferred,
          previous.x,
          false,
          equilibrium,
          undefined,
          true,
          angles,
          true,
        );
        if (alternate.accepted) solved = alternate;
      }
    }
    lastFit = { desired: preferred, tasks, solved };
    if (!solved.accepted) {
      const name = row.instants.find((a) => a.filmSecond === second)?.name ??
        second;
      if (
        solved.balanceStatus !== "supported" &&
        (solved.miss <= GeometryFilm.FILM_REFINEMENT ||
        solved.outside >= solved.miss)
      )
        return fail("balance", solved.outside, "The fitted centre remains outside the support hull in metres.", name);
      return fail("reach", solved.miss, "The joint-limited fit misses " + solved.where +
        " by " + solved.miss + " m of position or equivalent normal displacement.", name);
    }
    for (const bearing of held) {
      // Track one material point through the swing. When a heel
      // releases and the ball lands, the ball starts ahead of the heel.
      const landing = departures.get(bearing);
      if (landing && bearing.end === second) {
        const position = Rigid.preparePoint(solved.root)(
          rigSite(rig, solved.bones, landing.site)!.position,
        );
        launches.set(bearing, { position, rotation: Q.identity() });
      }
      const shin = floorKnees.get(bearing)?.shin;
      if (shin && bearing.start === second) {
        const actual = Rigid.prepareCompose(solved.root)(
          shin.read(solved.bones),
        );
        const y = bearing.frame?.position.y ?? floor;
        bearing.frame ??=
          { position: { ...actual.position, y }, rotation: Q.identity() };
        const point = { x: 0, y: 0, z: 0 };
        bearing.support = { kind: "ground", frame: bearing.frame, point };
        const place = Rigid.preparePoint(actual);
        const patch = shin.patch.map((p) => ({ ...place(p), y }));
        const local = Rigid.prepareLocalPoint(bearing.frame);
        const boundary = patch.length
          ? Geometry.prepareConvexHull2D()([point, ...patch.map(local)])
          : undefined;
        materials.set(bearing, {
          bone: shin.bone,
          point,
          patch: boundary,
          normal: { x: 0, y: 1, z: 0 },
          clearance: shin.lowest(actual) - y,
        });
        floorKnees.set(bearing, {
          bearing,
          target: bearing.frame,
          shin,
          patch,
        });
      } else if (!bearing.frame) {
        const point = Rigid.preparePoint(solved.root)(
          rigSite(rig, solved.bones, bearing.site)!.position,
        );
        bearing.frame =
          { position: { ...point, y: floor }, rotation: Q.identity() };
        bearing.support = { kind: "ground", height: floor };
      }
    }
    const current: IStanceKey = {
      second,
      position: solved.root.position,
      yaw: solved.heading,
      x: solved.x,
    };
    if (previous) {
      const through = held.filter((b) => b.start < second).map(task);
      for (const item of relative)
        if (item.bearing.start < second && second <= item.bearing.end)
          through.push(item);
      const swing = swings.get(second);
      const before = previous.second;
      const approach = braces.filter(
        ({ task }) => task.bearing.start === second || task.bearing.end === before,
      );
      const curve = span(
        previous,
        current,
        through,
        swing
          ? (u, tasks) => [...tasks, swing(u, solved)]
          : approach.length
            ? (u, tasks) =>
                u === 0.5
                  ? [...tasks, ...approach.map((b) => b.approach)]
                  : tasks
            : undefined,
      );
      if (!curve)
        return fail("support", second, "Unable to retain all common contact surfaces through the move." + discontinuity, second);
      spans.push(curve);
    }
    previous = current;
  }
  for (const item of bearings) {
    const { part, region, start: on, end } = item;
    const foot = part === "leftFoot" || part === "rightFoot";
    const inherited = on === start
      ? input.entry.find((c) => c.part === part && c.region === region)
      : undefined;
    contacts.push({
      performer,
      action,
      part,
      region,
      start: on,
      end,
      support: item.support!,
      counterpart: null,
      kind: item.grip
        ? "grip"
        : item.pivot
          ? "pivot"
          : foot
            ? "plant"
            : part === "seat"
              ? "seat"
              : part === "back"
                ? "lie"
                : "bear",
      socket: foot
        ? item.site.startsWith("sole") && rig.sites.get(item.site)?.bone === part
          ? { type: "point", point: rig.sites.get(item.site)!.frame.position }
          : item.site.startsWith("ball")
            ? "ball"
            : item.site.startsWith("heel")
              ? "heel"
              : item.site.startsWith("toe")
                ? "toe"
                : undefined
        : item.site.startsWith("palmBearing")
          ? { type: "point", point: rig.sites.get(item.site)!.frame.position }
          : undefined,
      material: item.material ?? materials.get(item),
      load: inherited?.load,
    });
    const continuous = foot && bearings.some((prior) => prior !== item && prior.part === part &&
      prior.end === on && (prior.pivot || item.pivot));
    if (foot && !continuous && on > start && on <= row.interval.end)
      footfalls.push({ performer, foot: part, filmSecond: on, point: item.frame!.position,
        id: JSON.stringify([performer, action, row.occurrence.path, row.occurrence.iterations, "support", part, on]),
        velocity: { x: 0, y: 0, z: 0 } });
  }
  const single: ITravelPose | undefined = !spans.length && previous ? (() => {
    const turn = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(previous.yaw);
    const tilt = Q.multiply(turn, Q.prepareAxisAngle({ x: 1, y: 0, z: 0 })(previous.x[0]!));
    return {
      root: { position: previous.position,
        rotation: Q.multiply(root.rotation, Q.multiply(tilt, Q.prepareAxisAngle({ x: 0, y: 0, z: 1 })(previous.x[1]!))) },
      velocity: { x: 0, y: 0, z: 0 }, angularVelocity: { x: 0, y: 0, z: 0 },
      joints: model.unpack(previous.x), limbs: {},
    };
  })() : undefined;
  function at(second: number, left: boolean): ITravelPose {
    if (single) return single;
    let lo = 0, hi = spans.length;
    while (hi - lo > 1) {
      const mid = Math.floor((lo + hi) / 2);
      if (knots[mid]! < second || (!left && knots[mid] === second)) lo = mid;
      else hi = mid;
    }
    const pose = spans[lo]!(second);
    if (!braces.length && !crossingPalms.length) return pose;
    const joints = [...pose.joints];
    for (const { start: a, end: b, open } of crossingPalms) {
      const u = second < a
        ? (second - start) / (a - start)
        : second > b
          ? (input.end - second) / (input.end - b)
          : 1;
      const share = rest.share(u);
      for (const bone of Object.keys(open) as Bone[]) {
        if (!rig.parents.has(bone)) continue;
        const from = entry.get(bone);
        const [x, y, z] = open[bone]!;
        joints.push({
          bone,
          flexion: (1 - share) * (from?.flexion ?? 0) + share * x,
          abduction: (1 - share) * (from?.abduction ?? 0) + share * y,
          twist: (1 - share) * (from?.twist ?? 0) + share * z,
        });
      }
    }
    for (const { task, open } of braces) {
      const { start: a, end: b } = task.bearing;
      const u = second < a
        ? (second - start) / (a - start)
        : second > b
          ? (input.end - second) / (input.end - b)
          : 1;
      const share = rest.share(u);
      if (tucked.size && share < 1) {
        // A hanging wrist must follow the outward sweep of the thigh
        // until the palm takes over as a relative bearing.
        const side = task.bearing.part === "leftHand" ? "left" : "right";
        const hip = joints.find((j) => j.bone === side + "UpperLeg");
        const arm = joints.find((j) => j.bone === side + "UpperArm");
        if (
          hip?.abduction &&
          hip.abduction > 0 &&
          typeof arm?.abduction === "number"
        )
          arm.abduction += (1 - share) * hip.abduction;
      }
      for (const bone of Object.keys(open) as Bone[]) {
        if (!rig.parents.has(bone)) continue;
        const from = entry.get(bone);
        const [x, y, z] = open[bone]!;
        joints.push({
          bone,
          flexion: (1 - share) * (from?.flexion ?? 0) + share * x,
          abduction: (1 - share) * (from?.abduction ?? 0) + share * y,
          twist: (1 - share) * (from?.twist ?? 0) + share * z,
        });
      }
    }
    return { ...pose, joints };
  }
  return { success: true, value: { contacts, footfalls, knots, at } };
}

type Result = IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null>;
