import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieHumanLimbGoal,
  IAutoMovieJointPose,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { handSite } from "../human-goals/handSite";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import { massCentre } from "../human-support/massCentre";
import { supportLength } from "../human-support/supportLength";
import { motionFailure } from "../motion/motionFailure";
import type { IRig } from "../performance/retainedRigs";
import type { IHumanAction } from "./IHumanAction";
import { fixedResponsePoint } from "./fixedResponsePoint";
import { prepareRecoil } from "./prepareRecoil";

/**
 * Lean the body above the hips away from a source or toward it.
 *
 * The source is where it stands when the lean opens: a world point, the place on
 * this body that a partner's hand touches, the partner itself where it pulls on a
 * grip, or the source's own place where nothing touches. The hips travel by the
 * shift, the trunk turns about them, and the feet stay. Whether the legs reach
 * and the body stands is left to the common solve.
 *
 * @param place Where a site of another performer, or its root, is at a film second.
 */
export function prepareContactLean(
  action: IHumanAction,
  part: Extract<IHumanAction.Part, { type: "trunkLean" }>,
  actions: readonly IHumanAction[],
  rig: IRig,
  root: Frame,
  entered: readonly IAutoMovieJointPose[],
  sources?: ReadonlyMap<string, Reader.ISubject>,
  place?: (id: string, site: string | undefined, second: number) => Frame | undefined,
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { row } = action;
  const { toward, angle, shift = 0, rise, fall, peak = 1, within, prepares, recoil } = part.props;
  const fail = (reason: string, kind: string = "service") => motionFailure("motion.trunk", kind, row.action,
    "a lean of the hips toward a source or away from it", reason);
  if (toward?.type !== "target" || within?.length || prepares || typeof peak !== "number" ||
      typeof rise !== "object" || typeof fall !== "object")
    return fail("The direction or the window belongs to another lean law.");
  if (!rig.skeleton || !rig.resolve) return fail("The body has no rig.", "reference");
  const times: ReadonlyMap<string, number> = new Map(row.instants.map(({ name, filmSecond }) => [name, filmSecond]));
  const start = times.get(rise.start), full = times.get(rise.end), release = times.get(fall.start), end = times.get(fall.end);
  if (start === undefined || full === undefined || release === undefined || end === undefined ||
      start >= full || full > release || release >= end)
    return fail("The response needs an ordered arrival, hold and recovery.", "timing");
  const degrees: number | undefined = readAngle();
  if (degrees === undefined) return fail("The angle needs a resolved number or a measured mass.");
  const metres: number | undefined = typeof shift === "number" ? shift : supportLength(shift, rig, row.performer);
  if (metres === undefined) return fail("The shift needs a measured length.", "reference");

  const bones = rig.resolve({ skeleton: rig.skeleton.id, root: null, joints: [...entered] });
  const hips = bones[Index.hips];
  if (!hips) return fail("The body has no pelvis.", "reference");
  const centre: Vector = hips.worldPosition;
  const { target, most = 180 } = toward;
  const found: { site: string | null } | string | undefined = readContact();
  if (typeof found === "string") return fail(found, "conflict");
  const touched: { site: string | null } | undefined = found;
  const toLocal: (point: Vector) => Vector = Rigid.prepareLocalPoint(root);
  /** The source at a film second, in the entered root. */
  function source(second: number): Vector | undefined {
    const fixed: Vector | undefined = fixedResponsePoint(target);
    if (fixed) return toLocal(fixed);
    // A touch pushes from the place on this body where it lands.
    const site = touched?.site ? rig.sites.get(touched.site) : undefined;
    const carrier = site && bones[Index[site.bone]];
    if (carrier) return Rigid.preparePoint(Rigid.bone(carrier))(site.frame.position);
    if ((target.type !== "site" && target.type !== "root") || !target.entity) return undefined;
    // A pull goes along the line between the bodies, whatever way the gripped arm points.
    const own: Frame | undefined = touched ? undefined : place?.(target.entity, target.type === "site" ? target.site : undefined, second);
    const other: Frame | undefined = own ?? place?.(target.entity, undefined, second) ?? sources?.get(target.entity)?.root;
    return other && toLocal(other.position);
  }
  const opening: Vector | undefined = source(start);
  if (!opening) return fail("The place of the source is not known.", "reference");
  const sign: number = toward.away ? -1 : 1;
  function heading(point: Vector): number | null {
    const way: Vector = V.horizontal(V.subtract(point, centre));
    return V.length(way) > 0 ? Math3.clamp(V.heading(way), -most, most) : null;
  }
  const faced: number | null = heading(opening);
  if (faced === null) return fail("The source lies on the axis of the hips.");
  const live: boolean = toward.track === "live";

  const world = Rigid.prepareCompose(root);
  const legs: { hip: Vector; foot: Vector; length: number; goal: IAutoMovieHumanLimbGoal }[] = [];
  for (const side of ["left", "right"] as const) {
    const hip = bones[Index[`${side}UpperLeg`]], knee = bones[Index[`${side}LowerLeg`]], foot = bones[Index[`${side}Foot`]];
    if (!hip || !knee || !foot) return fail("A leg is incomplete.", "reference");
    const length: number = V.distance(hip.worldPosition, knee.worldPosition) + V.distance(knee.worldPosition, foot.worldPosition);
    const ankle: Frame = world(Rigid.bone(foot));
    const bend: Vector = Rigid.preparePoint(root)({ ...knee.worldPosition, z: knee.worldPosition.z + length });
    legs.push({ hip: hip.worldPosition, foot: foot.worldPosition, length,
      goal: { point: ankle.position, rotation: ankle.rotation, bend, planted: true, reach: "exact" } });
  }
  const pivot: Vector = V.scale(V.add(legs[0]!.hip, legs[1]!.hip), 0.5);
  const upright: boolean = row.entryBase === "standing" || row.entryBase === "leaning";
  const weight = prepareRecoil({ start, full, release, end,
    speed: recoil === undefined ? 0 : recoil / (degrees * Math.abs(peak) || 1) });
  const limbs = { leftLeg: legs[0]!.goal, rightLeg: legs[1]!.goal };
  return { success: true, value: { contacts: [], footfalls: [], knots: [...new Set([start, full, release, end])],
    at(second, left) {
      const { value: u, rate } = weight(second, left);
      const point: Vector | undefined = live ? source(Math3.clamp(second, start, end)) : opening;
      const way: number = (point && heading(point)) ?? faced;
      const direction: Vector = Q.rotateVector(Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(way), { x: 0, y: 0, z: 1 });
      const axis: Vector = { x: direction.z, y: 0, z: -direction.x };
      const amount: number = sign * peak * degrees;
      const travel: Vector = V.scale(direction, metres * sign * peak);
      const spin: Vector = V.scale(axis, amount * Q.DEG2RAD);
      const rotation = Q.prepareAxisAngle(axis)(amount * u);
      const rotated: Vector = Q.rotateVector(rotation, pivot);
      const position: Vector = V.add(V.subtract(pivot, rotated), V.scale(travel, u));
      const velocity: Vector = V.subtract(travel, V.cross(spin, rotated));
      // Lower the pelvis by the largest reach deficit of a standing leg, and
      // differentiate the same constraint to keep the vertical speed.
      let drop: number = 0, slope: number = 0;
      if (upright) for (const leg of legs) {
        const hip: Vector = Q.rotateVector(rotation, leg.hip);
        const delta: Vector = V.subtract(V.add(position, hip), leg.foot);
        const height: number = Math.sqrt(Math.max(0, leg.length ** 2 - delta.x ** 2 - delta.z ** 2));
        const excess: number = delta.y - height;
        if (excess <= drop || height === 0) continue;
        const speed: Vector = V.add(velocity, V.cross(spin, hip));
        slope = speed.y + (delta.x * speed.x + delta.z * speed.z) / height;
        drop = excess;
      }
      return { root: world({ position: { ...position, y: position.y - drop }, rotation }), limbs, joints: [],
        angularVelocity: Q.rotateVector(root.rotation, V.scale(spin, rate)),
        // A source that moves turns the way too, so its speed is read from the places.
        velocity: live ? null : Q.rotateVector(root.rotation, V.scale({ ...velocity, y: velocity.y - slope }, rate)) };
    },
  } };

  function readAngle(): number | undefined {
    if (angle === undefined) return 0;
    if (typeof angle === "number") return angle;
    if (!("type" in angle) || angle.type !== "force") return undefined;
    const mass = massCentre(rig, rig.resolve!({ skeleton: rig.skeleton!.id, root: null, joints: [...entered] }))?.mass;
    return mass && Math.atan2(angle.newtons * angle.share, mass * Gravity.STANDARD) / Q.DEG2RAD;
  }
  /** The touch or grip of a partner on this body at the opening, with the touched site, null for a grip. */
  function readContact(): { site: string | null } | string | undefined {
    if (target.type !== "site" || !target.entity) return undefined;
    let claim: { site: string | null } | undefined;
    for (const { row: other, parts } of actions) {
      if (other.performer !== target.entity || other.entry > start! || other.interval.end < start!) continue;
      const second = (name: string): number | undefined => other.instants.find((time) => time.name === name)?.filmSecond;
      for (const reach of parts) {
        let site: string | null | undefined;
        if (reach.type === "gripOn") {
          const { target: held, side, time } = reach.props;
          if (held.type === "site" && held.entity === row.performer && handSite(side) === target.site && second(time) === start) site = null;
        } else if (reach.type === "reachArm") {
          const stage = reach.props.stages[0];
          if (stage?.type === "goal" && stage.touch && stage.goal.effector.type === "hand" && stage.goal.target.type === "site" &&
              handSite(reach.props.side, stage.goal.effector.surface) === target.site &&
              stage.goal.target.entity === row.performer && second(stage.start) === start) site = stage.goal.target.site;
        }
        if (site === undefined) continue;
        if (claim) return "Two contacts claim the reacting site.";
        claim = { site };
      }
    }
    return claim;
  }
}
