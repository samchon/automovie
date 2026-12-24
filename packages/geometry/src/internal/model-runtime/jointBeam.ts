import type {
  IAutoMovieModelJointTravel,
  IAutoMovieMotionBranch,
} from "@automovie/interface";

import type { IModelInput } from "./IModelInput";

export function jointBeam(
  input: IModelInput, joint: IAutoMovieModelJointTravel, beam: IAutoMovieModelJointTravel.IBeam,
): IAutoMovieMotionBranch {
  const shape = input.parts.find((part) => part.id === joint.carries[0])?.shape;
  if (joint.kind !== "hinge" || joint.carries.length !== 1 || shape?.type !== "strut" ||
    typeof shape.radius !== "number" || shape.radius <= 0 || shape.from.part !== null ||
    shape.from.contact !== joint.id || shape.to.part !== null || shape.to.contact !== joint.id ||
    Object.keys(shape.from).length !== 2 || Object.keys(shape.to).length !== 3 ||
    !shape.to.reach || Object.keys(shape.to.reach).length !== 1 ||
    !shape.to.reach.x || shape.to.reach.x <= 0 || shape.length || shape.rim || shape.scale || shape.clear)
    throw new RangeError(`Beam ${joint.id} must span one round bar along the hinge's +X`);
  if (
    beam.density <= 0 ||
    beam.stiffness <= 0 ||
    beam.leaves < 0 ||
    beam.damping <= 0 ||
    beam.damping >= 1
  )
    throw new RangeError(`Invalid beam material on ${joint.id}`);
  return {
    ...beam,
    length: shape.to.reach.x,
    radius: shape.radius,
    tip: shape.radius,
  };
}
