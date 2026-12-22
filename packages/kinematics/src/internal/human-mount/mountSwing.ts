import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryUnitStepOperations as Unit,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame, IAutoMovieVector3 as Vector } from "@automovie/interface";

import { sameAttitude } from "../human-support/sameAttitude";
import { supportSwing } from "../human-support/supportSwing";

// Cheetah-Software c71c5a138d3e common/src/Controllers/FootSwingTrajectory.cpp:17-36,
// common/include/Math/Interpolation.h:25-49 and common/test/test_footswing.cpp:8-69.
// The world-space swing is affine in its landing point. Apply the same
// coefficients to the moving rest's displacement. Its velocity then enters
// with weight one at touchdown, zero at lift-off. Lift is measured at the sole.
export function mountSwing(from: Frame, landed: Frame, root: Frame, leave: number, land: number, lift: number) {
  const swing = supportSwing(from, landed, leave, land, lift, undefined, undefined, true);
  if (!swing || !(from.position.y + lift >= landed.position.y)) return undefined;
  const local: Frame = Rigid.prepareRelative(root)(landed);
  return {
    /** How far the foot is on its way, from 0 on the ground to 1 on the rest. */
    phase: (time: number): number => time <= leave ? 0 : time >= land ? 1 : swing(time).phase,
    /**
     * The sole at an instant. `rest` is where the rest is once the foot stands on
     * it, which a stirrup or a rocking peg no longer keeps relative to the rider.
     */
    at(time: number, rider: Frame, rest?: Frame): { readonly frame: Frame; readonly phase: number } {
      if (time <= leave) return { frame: from, phase: 0 };
      if (rest) return { frame: rest, phase: 1 };
      const live: Frame = Rigid.prepareCompose(rider)(local);
      if (time >= land) return { frame: live, phase: 1 };
      const u: number = (time - leave) / (land - leave);
      const sample = swing(time);
      const phase: number = sample.phase;
      const fixed: Frame = sample.frame;
      const delta: Vector = V.subtract(live.position, landed.position);
      const position: Vector = V.addScaled(fixed.position, delta, phase);
      position.y = fixed.position.y + (u <= 0.5 ? 0 : Unit.smoothstep(2 * u - 1) * delta.y);
      const rotation = sameAttitude(live.rotation, landed.rotation) ? fixed.rotation :
        Q.prepareSlerp(from.rotation, live.rotation)(phase);
      return { frame: { position, rotation }, phase };
    },
  };
}
