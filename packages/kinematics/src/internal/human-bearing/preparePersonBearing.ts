import {
  AutoMovieGeometryMath,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import {
  AutoMovieHumanoidRestFrame,
  AutoMovieHumanDefaultHumanoidRom as Rom,
} from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import { preparePairs } from "../audit/preparePairs";
import type { ApplyGoals } from "../human-action/ApplyGoals";
import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import { bearingPose } from "./bearingPose";

/** One material fit per matched pair. Read either side directly without a recursive partner seek. */
export function preparePersonBearing(
  actions: readonly IHumanAction[],
  context: IGoalContext,
  previous: ReadonlyMap<string, ApplyGoals>,
  contacts: Reader.IContact[],
  consumed: Set<IHumanAction.Part>,
): IAutoMovieResult<ReadonlyMap<string, ApplyGoals>, IAutoMovieCompilerFinding, null> {
  const roles: IRole[] = [];
  for (const { row, parts } of actions) for (const part of parts)
    if (part.type === "bearPerson") roles.push({ row, part });
  const result = new Map(previous);
  const prepared: Reader.IContact[] = [];
  const paired = new Set<IHumanAction.Part>();
  const rest = Sampling.prepareMinimumJerk();
  for (const item of roles) {
    const { part, row } = item;
    if (part.props.role !== "borne") continue;
    context.visit?.(row);
    const { from, start, end, to } = clock(item);
    const { partners, key, secondKey, extra, down } = part.props;
    const fail = (kind: string, reason: string) => motionFailure(
      "motion.bearPerson",
      kind,
      row.action,
      "matching independent participants with ordered bearing intervals",
      reason,
    );
    if (partners.borne !== row.performer || partners.bearer === partners.borne ||
        row.interval.start !== from || from > start || start >= end || end > to || to !== row.interval.end)
      return fail("timing", "The coupling is incomplete, self-referential or out of order.");
    if (partners.second || secondKey || extra || down)
      return fail("service", "A multiple bearer, additional load or prescribed landing needs a separate solve.");
    const peers = roles.filter((other) => other.row.performer === partners.bearer &&
      other.part.props.role === "bearer" && other.row.interval.start === from && other.row.interval.end === to);
    const peer = peers[0];
    if (peers.length !== 1 || !peer || consumed.has(peer.part) || paired.has(peer.part) ||
        !same(clock(peer), { from, start, end, to }) ||
        !same({ ...part.props, role: "bearer" }, peer.part.props))
      return fail("conflict", "The two bodies do not name the same hold on the same clock.");
    function participant(role: IRole) {
      const rig = context.rigs.get(role.row.performer);
      const source = context.base(role.row.performer, { filmSecond: from });
      return rig?.resolve && source?.bones && !source.limbs.length
        ? { rig, source, row: role.row }
        : undefined;
    }
    const bearer = participant(peer), borne = participant(item);
    if (!bearer || !borne)
      return fail("reference", "Missing independent articulated entry poses.");
    const fit = bearingPose(bearer, borne, key, start, end, prepared, from, to);
    if (!fit.success) return fit;
    const bearerActor = bearer, borneActor = borne, fitted = fit.value;
    const sep = V.subtract(
      borneActor.source.root.position,
      bearerActor.source.root.position,
    );
    const horiz = Math.hypot(sep.x, sep.z);
    const sepUnit = horiz > 1e-6
      ? { x: sep.x / horiz, y: 0, z: sep.z / horiz }
      : { x: 0, y: 0, z: 0 };
    const armBone = (bone: Bone): boolean =>
      bone === "leftUpperArm" || bone === "rightUpperArm" ||
      bone === "leftLowerArm" || bone === "rightLowerArm" ||
      bone === "leftHand" || bone === "rightHand";
    function prepareRole(role: "bearer" | "borne") {
      const { rig, source } = role === "bearer" ? bearerActor : borneActor;
      const held = fitted[role];
      const initial = source.motion?.pose;
      const entry = new Map(
        initial?.joints.map((joint) => [joint.bone, joint]),
      );
      const curves = held.pose.joints.filter((joint) => joint !== entry.get(joint.bone)).map((
        joint,
      ) => {
        const a = entry.get(joint.bone);
        function axis(channel: "flexion" | "abduction" | "twist") {
          const x = a?.[channel] ?? AutoMovieHumanoidRestFrame[joint.bone]?.[channel]?.neutral ?? 0;
          const y = joint[channel];
          return (t: number) => y === null ? null : x + t * (y - x);
        }
        const flexion = axis("flexion"), abduction = axis("abduction"), twist = axis("twist");
        return { bone: joint.bone, isArm: armBone(joint.bone),
          read: (t: number) => ({ bone: joint.bone, flexion: flexion(t), abduction: abduction(t), twist: twist(t) }) };
      });
      const upperArms = (["leftUpperArm", "rightUpperArm"] as const)
        .filter((bone) => rig.parents.has(bone))
        .map((bone) => {
          const item = rig.skeleton?.bones.find((b) => b.bone === bone);
          const max = (item?.constraint ?? Rom[bone])?.abduction?.max ?? 0;
          const shoulder = source.bones?.[Index[bone]];
          const elbow = source.bones?.[Index[bone === "leftUpperArm" ? "leftLowerArm" : "rightLowerArm"]];
          const span = shoulder && elbow ? V.distance(shoulder.worldPosition, elbow.worldPosition) : 0;
          return { bone, max, span };
        });
      const pelvis = rigSite(rig, source.bones!, "hips");
      if (!pelvis) return undefined;
      const pivot = pelvis.position;
      const origin = Rigid.preparePoint(source.root)(pivot);
      const delta = V.subtract(Rigid.preparePoint(held.root)(pivot), origin);
      const angle = Q.prepareSlerp(source.root.rotation, held.root.rotation);
      const rotation = Q.multiply(
        held.root.rotation,
        Q.inverse(source.root.rotation),
      );
      const length = Math.hypot(rotation.x, rotation.y, rotation.z);
      const spin = V.scale(
        rotation,
        length
          ? (rotation.w < 0 ? -2 : 2) * Math.atan2(length, Math.abs(rotation.w)) / length
          : 0,
      );
      return {
        role,
        rig,
        source,
        held,
        entry,
        curves,
        upperArms,
        pivot,
        origin,
        delta,
        angle,
        spin,
      };
    }
    const bearerData = prepareRole("bearer"), borneData = prepareRole("borne");
    if (!bearerData || !borneData)
      return fail("reference", "Missing measured pelvis.");
    interface IArc {
      readonly outward: number;
      readonly upward: number;
      readonly armAbduct: number;
      readonly bearerArmAbduct: number;
      readonly bearerArmPower: number;
      readonly phased: boolean;
    }
    function sampleRole(
      data: NonNullable<ReturnType<typeof prepareRole>>,
      s: number,
      rate: number,
      arc: IArc,
    ) {
      const isBorne = data.role === "borne";
      const bump = Math.sin(Math.PI * s);
      const bumpRate = isBorne ? Math.PI * Math.cos(Math.PI * s) * rate : 0;
      let bearerArmS = s;
      for (let p = 1; p < arc.bearerArmPower; ++p) bearerArmS *= s;
      const sArm = arc.phased ? (isBorne ? s * s : bearerArmS) : s;
      const sHoriz = isBorne && arc.phased ? s * s : s;
      const sHorizRate = isBorne && arc.phased ? 2 * s * rate : rate;
      const sVert = isBorne && arc.phased ? Math.sin(0.5 * Math.PI * s) : s;
      const sVertRate = isBorne && arc.phased
        ? 0.5 * Math.PI * Math.cos(0.5 * Math.PI * s) * rate
        : rate;
      const joints = new Map(data.entry);
      for (const curve of data.curves) {
        const joint = curve.read(curve.isArm ? sArm : s);
        joints.set(joint.bone, joint);
      }
      const addAbd = isBorne ? arc.armAbduct : arc.bearerArmAbduct;
      if (addAbd > 0 && bump > 0) {
        for (const { bone, max } of data.upperArms) {
          const cur = joints.get(bone);
          const baseAbd = cur?.abduction ??
            AutoMovieHumanoidRestFrame[bone]?.abduction?.neutral ??
            0;
          joints.set(bone, {
            bone,
            flexion: cur?.flexion ?? AutoMovieHumanoidRestFrame[bone]?.flexion?.neutral ?? 0,
            abduction: Math.min(max, baseAbd + addAbd * bump),
            twist: cur?.twist ?? AutoMovieHumanoidRestFrame[bone]?.twist?.neutral ?? 0,
          });
        }
      }
      const pose = { ...data.held.pose, joints: [...joints.values()] };
      const q = data.angle(s);
      const arm = Q.rotateVector(q, data.pivot);
      const center = isBorne
        ? {
          x: data.origin.x + data.delta.x * sHoriz + sepUnit.x * arc.outward * bump,
          y: data.origin.y + data.delta.y * sVert + arc.upward * bump,
          z: data.origin.z + data.delta.z * sHoriz + sepUnit.z * arc.outward * bump,
        }
        : V.addScaled(data.origin, data.delta, s);
      const root = { rotation: q, position: V.subtract(center, arm) };
      const angularVelocity = V.scale(data.spin, rate);
      const linear = isBorne
        ? {
            x: data.delta.x * sHorizRate + sepUnit.x * arc.outward * bumpRate,
            y: data.delta.y * sVertRate + arc.upward * bumpRate,
            z: data.delta.z * sHorizRate + sepUnit.z * arc.outward * bumpRate,
          }
        : V.scale(data.delta, rate);
      const velocity = V.subtract(linear, V.cross(angularVelocity, arm));
      return {
        root,
        velocity,
        angularVelocity,
        pose,
        bones: data.rig.resolve!(pose),
      };
    }
    const bearerGeo = bearer.rig.geometry ??
      bearer.rig.segments ??
      bearer.rig.profile;
    const borneGeo = borne.rig.geometry ??
      borne.rig.segments ??
      borne.rig.profile;
    let chosen: IArc = {
      outward: 0,
      upward: 0,
      armAbduct: 0,
      bearerArmAbduct: 0,
      bearerArmPower: 1,
      phased: false,
    };
    if (bearerGeo && borneGeo) {
      const pairCheck = preparePairs(bearerGeo, borneGeo);
      const selfCheck = preparePairs(borneGeo, null);
      const bearerSelfCheck = preparePairs(bearerGeo, null);
      const aSlots = bearerGeo.segments.filter((seg) => seg.shapes.length).map(
        ({ bone }) => ({ bone, index: Index[bone as Bone] }),
      );
      const bSlots = borneGeo.segments.filter((seg) => seg.shapes.length).map(
        ({ bone }) => ({ bone, index: Index[bone as Bone] }),
      );
      const aFrames = new Map<string, Frame>();
      const bFrames = new Map<string, Frame>();
      const limit = Film.FILM_SELF - Film.FILM_REFINEMENT;
      function excursion(
        data: NonNullable<ReturnType<typeof prepareRole>>,
        distance: number,
      ): number {
        // A shoulder rotation sweeps an elbow chord of 2 L sin(theta / 2).
        return data.upperArms.reduce(
          (angle, { max, span }) =>
            span > 0
              ? Math.max(
                  angle,
                  Math.min(
                    max,
                    2 * Math.asin(Math.min(1, distance / (2 * span))) / Q.DEG2RAD,
                  ),
                )
              : angle,
          0,
        );
      }
      const steps = 32;
      function evaluateArc(arc: IArc) {
        let worst = 0, worstS = 0.5, worstBearer = "", worstBorne = "";
        for (let k = 1; k < steps; ++k) {
          const s = k / steps;
          const aSample = sampleRole(bearerData!, s, 0, arc);
          const bSample = sampleRole(borneData!, s, 0, arc);
          const placeA = Rigid.prepareCompose(aSample.root);
          const placeB = Rigid.prepareCompose(bSample.root);
          for (const { bone, index } of aSlots) {
            const j = aSample.bones[index];
            if (j) aFrames.set(bone, placeA(Rigid.bone(j)));
          }
          for (const { bone, index } of bSlots) {
            const j = bSample.bones[index];
            if (j) bFrames.set(bone, placeB(Rigid.bone(j)));
          }
          const cross = pairCheck(aFrames, bFrames);
          const self = selfCheck(bFrames, bFrames);
          const bearerSelf = bearerSelfCheck(aFrames, aFrames);
          if (!cross || !self || !bearerSelf)
            return { depth: Infinity, s, bearerBone: "", borneBone: "" };
          if (cross.depth > worst) {
            const [aBone = "", bBone = ""] = cross.where.split("/");
            worst = cross.depth;
            worstS = s;
            worstBearer = aBone;
            worstBorne = bBone;
          }
          if (self.depth > worst) {
            worst = self.depth;
            worstS = s;
            worstBearer = "";
            worstBorne = self.where;
          }
          if (bearerSelf.depth > worst) {
            worst = bearerSelf.depth;
            worstS = s;
            worstBearer = bearerSelf.where;
            worstBorne = "";
          }
        }
        return {
          depth: worst,
          s: worstS,
          bearerBone: worstBearer,
          borneBone: worstBorne,
        };
      }
      // Measure actual solid penetration directly; only introduce phased
      // clearance proportional to measured excess depth if needed.
      let best = evaluateArc(chosen);
      if (best.depth > limit) {
        function consider(candidate: IArc): void {
          const probe = evaluateArc(candidate);
          if (probe.depth >= best.depth) return;
          best = probe;
          chosen = candidate;
        }
        consider({ ...chosen, phased: true, bearerArmPower: 2 });
        // Test each independent freedom against both bodies. A change
        // that clears one pair can introduce a deeper collision elsewhere.
        while (
          best.depth > limit &&
          !AutoMovieGeometryMath.overflowsBinary64(best.depth)
        ) {
          const prior = chosen;
          const depth = best.depth;
          const distance = (depth - limit +
            Film.FILM_REFINEMENT) /
            Math.sin(Math.PI * best.s);
          const lift = prior.upward + distance;
          const out = prior.outward + distance;
          const spread = prior.armAbduct + excursion(borneData, distance);
          const open = prior.bearerArmAbduct + excursion(bearerData, distance);
          consider({ ...prior, upward: lift });
          if (best.depth > limit && horiz > 0)
            consider({ ...prior, outward: out });
          if (best.depth > limit && spread > prior.armAbduct)
            consider({ ...prior, armAbduct: spread });
          if (best.depth > limit && open > prior.bearerArmAbduct)
            consider({ ...prior, bearerArmAbduct: open });
          if (best.depth > limit)
            consider({ ...prior, upward: lift, outward: out, armAbduct: spread, bearerArmAbduct: open });
          if (depth - best.depth < Film.FILM_REFINEMENT) break;
        }
        if (best.depth > limit) return fail("clearance",
          `The transfer still overlaps by ${best.depth} m at progress ${best.s} (${best.bearerBone}/${best.borneBone}).`);
      }
    }
    for (const data of [bearerData, borneData]) {
      const prior = result.get(data.source.id);
      result.set(data.source.id, (instant, actor) => {
        const time = instant.filmSecond;
        const left = instant.side === "left";
        if (
          time < from || time > to || (time === from && left) || (time === to && !left)
        )
          return prior ? prior(instant, actor) : { success: true, value: actor };
        if (time >= start && time <= end)
          return { success: true, value: { ...actor, root: data.held.root, bones: data.held.bones, motion: {
            pose: data.held.pose, expression: actor.motion?.expression ?? null } } };
        const duration = time < start ? start - from : end - to;
        const u = (time - (time < start ? from : to)) / duration;
        const s = rest.share(u), rate = rest.rate(u) / duration;
        const sampled = sampleRole(data, s, rate, chosen);
        return { success: true, value: { ...actor, root: sampled.root, velocity: sampled.velocity,
          angularVelocity: sampled.angularVelocity, bones: sampled.bones,
          motion: { pose: sampled.pose, expression: actor.motion?.expression ?? null } } };
      });
    }
    paired.add(part).add(peer.part);
  }
  for (const role of roles) if (!paired.has(role.part)) {
    context.visit?.(role.row);
    return motionFailure(
      "motion.bearPerson",
      "reference",
      role.row.action,
      "a matching borne participant",
      "No carried body shares this bearing interval.",
    );
  }
  for (const part of paired) consumed.add(part);
  for (const contact of prepared) contacts.push(contact);
  return { success: true, value: result };
}
type Part = Extract<IHumanAction.Part, { type: "bearPerson" }>;

interface IRole {
  row: Reader.IAction;
  part: Part;
}

// A reached declaration is a tree of arrays, records and primitive values.
// Partners may have supplied their record properties in different orders.
function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (
    !a ||
    !b ||
    typeof a !== "object" ||
    typeof b !== "object" ||
    Array.isArray(a) !== Array.isArray(b)
  )
    return false;
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) =>
    Object.hasOwn(b, key) && same(Reflect.get(a, key), Reflect.get(b, key)));
}

function clock({ row, part: { props } }: IRole) {
  const times = new Map(row.instants.map((i) => [i.name, i.filmSecond]));
  const start = times.get(props.start) ?? NaN;
  const end = times.get(props.end) ?? NaN;
  const from = props.reach === undefined
    ? start
    : (times.get(props.reach) ?? NaN);
  const to = props.back === undefined ? end : (times.get(props.back) ?? NaN);
  return { from, start, end, to };
}
