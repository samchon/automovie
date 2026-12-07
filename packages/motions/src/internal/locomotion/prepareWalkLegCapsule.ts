import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPrepareWalkLegCapsulesBones as IBones } from "./IPrepareWalkLegCapsulesBones";
import type { IWalkLegCapsulesCapsule } from "./IWalkLegCapsulesCapsule";
import { WALK_LEG_CAPSULES_DEGENERATE } from "./WALK_LEG_CAPSULES_DEGENERATE";
import { WALK_LEG_CAPSULES_POWER_STEPS } from "./WALK_LEG_CAPSULES_POWER_STEPS";
import { WALK_LEG_CAPSULES_SEED } from "./WALK_LEG_CAPSULES_SEED";

/**
 * A leg segment's bounding capsule at rest: a thigh's or a shank's about
 * its bone's line, as far along it as any of its probes (corners and points
 * of the bone's axis) projects, so the leg carries it however the knee bends;
 * a foot's or the toes' about the principal direction of its probes through
 * their mean (the principal-axis bounding capsule, Eberly 2008, Fitting 3D
 * Data with a Cylinder), carried rigidly with the foot. Each radius is the
 * farthest any probe lies from its axis, so the capsule bounds the probes
 * whichever axis the power iteration settles on. The canonical rig rests
 * unrotated, so a bone's frame at rest is its joint.
 */
export function prepareWalkLegCapsule(
  body: IAutoMovieMotionHumanBody,
  m: IAutoMovieMotionHumanAuditTangleModel.IModel,
  { index, child }: IBones,
  i: number,
): IWalkLegCapsulesCapsule {
  const joint: IAutoMovieVector3 = body.rest[index]!;
  const pose: IAutoMovieRigidTransform = m.rest[i]!.pose;
  const points: IAutoMovieVector3[] = m.parts[i]!.probes.map(
    (probe: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.add(
          pose.position,
          AutoMovieEngineQuaternion.rotateVector(pose.rotation, probe),
        ),
        joint,
      ),
  );
  let origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  let axis: IAutoMovieVector3;
  if (child !== undefined)
        axis = AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.subtract(body.rest[child]!, joint),
        );
  else {
    for (const p of points)
          origin = AutoMovieEngineVector3.add(
            origin,
            AutoMovieEngineVector3.scale(p, 1 / points.length),
          );

        // The principal direction by power iteration on the scatter.
    const centred: IAutoMovieVector3[] = points.map(
      (p: IAutoMovieVector3): IAutoMovieVector3 =>
        AutoMovieEngineVector3.subtract(p, origin),
    );
    function scatter(v: IAutoMovieVector3): IAutoMovieVector3 {
      let x: number = 0;
      let y: number = 0;
      let z: number = 0;
      for (const d of centred) {
        const weight: number = AutoMovieEngineVector3.dot(d, v);
        x += d.x * weight;
        y += d.y * weight;
        z += d.z * weight;
      }
      return { x, y, z };
    }
    axis = WALK_LEG_CAPSULES_SEED;
    for (let k: number = 0; k < WALK_LEG_CAPSULES_POWER_STEPS; k++) {
      const next: IAutoMovieVector3 = scatter(axis);
      if (
            AutoMovieEngineVector3.length(next) < WALK_LEG_CAPSULES_DEGENERATE
          )
            break;
      axis = AutoMovieEngineVector3.normalize(next);
    }
  }
  let lo: number = Infinity;
  let hi: number = -Infinity;
  let radius: number = 0;
  for (const p of points) {
    const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(p, origin);
    const s: number = AutoMovieEngineVector3.dot(d, axis);
    lo = Math.min(lo, s);
    hi = Math.max(hi, s);
    radius = Math.max(
          radius,
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(
              d,
              AutoMovieEngineVector3.scale(axis, s),
            ),
          ),
        );
  }
  return {
    line: child !== undefined,
    lo,
    hi,
    from: AutoMovieEngineVector3.add(
      origin,
      AutoMovieEngineVector3.scale(axis, lo),
    ),
    to: AutoMovieEngineVector3.add(
      origin,
      AutoMovieEngineVector3.scale(axis, hi),
    ),
    radius,
  };
}
