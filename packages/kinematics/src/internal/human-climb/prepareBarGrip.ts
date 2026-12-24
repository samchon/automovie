import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { bindPowerDigits } from "../human-power-grip/bindPowerDigits";
import { curlPowerDigit } from "../human-power-grip/curlPowerDigit";
import type { IRig } from "../performance/retainedRigs";

/** Fit the phalanx capsules to each cylindrical hold once, in wrist space. */
export function prepareBarGrip(
  rig: IRig, side: AutoMovieHumanSide, entered: readonly IAutoMovieJointPose[], grip: Vector,
  rung: { axis: Vector; radius: number; rotation: IAutoMovieQuaternion },
  rail: { axis: Vector; radius: number; rotation: IAutoMovieQuaternion },
) {
  const skeleton = rig.skeleton!;
  const geometry = rig.geometry ?? rig.segments ?? rig.profile;
  if (!skeleton.bones.some((bone) => bone.parent === side + "Hand"))
    return () => [];
  if (!geometry) return null;
  const bound = bindPowerDigits(skeleton, geometry.segments, side);
  if (!bound.success) return null;
  const wrist = { position: V.scale(grip, -1), rotation: Q.identity() };
  function distance(hold: typeof rung) {
    const axis = Q.rotateVector(Q.inverse(hold.rotation), hold.axis);
    const project = (p: Vector) => V.addScaled(p, axis, -V.dot(p, axis));
    // Project the segment perpendicular to the cylinder and find
    // the nearest point of that segment to the axis at the origin.
    return (a: Vector, b: Vector) => {
      const p = project(a), d = V.subtract(project(b), p);
      const extent = V.dot(d, d);
      const t = extent ? Math.max(0, Math.min(1, -V.dot(p, d) / extent)) : 0;
      return V.length(V.addScaled(p, d, t)) - hold.radius;
    };
  }
  const horizontal = distance(rung), vertical = distance(rail);
  const poses: ((closed: number, onRail: number) => IAutoMovieJointPose)[] = [];
  for (const links of bound.value.values()) {
    const cross = curlPowerDigit(
      skeleton.id,
      links,
      wrist,
      horizontal,
      Film.FILM_REFINEMENT_ANGLE,
    );
    const upright = curlPowerDigit(
      skeleton.id,
      links,
      wrist,
      vertical,
      Film.FILM_REFINEMENT_ANGLE,
    );
    if (!cross || !upright) return null;
    for (const [i, a] of cross.joints.entries()) {
      const base = entered.find((item) => item.bone === a.bone);
      const b = upright.joints[i]!;
      poses.push((closed: number, onRail: number): IAutoMovieJointPose => {
        function axis(key: "flexion" | "abduction" | "twist") {
          const from = base?.[key] ?? 0;
          return from + closed * (a[key] + onRail * (b[key] - a[key]) - from);
        }
        return { bone: a.bone, flexion: axis("flexion"), abduction: axis("abduction"), twist: axis("twist") };
      });
    }
  }
  return (closed: number, onRail: number) => poses.map((read) =>
    read(closed, onRail),
  );
}
