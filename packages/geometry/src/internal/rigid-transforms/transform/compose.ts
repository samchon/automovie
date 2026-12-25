import type {
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

import { prepareCompose } from "../rigidTransform/prepareCompose";
import { of } from "./of";

/**
 * A child's frame in its parent's space, by the parent's rotation and
 * translation; the child keeps its scale.
 *
 * Follows `RigidTransform::operator*` of Drake `a09e1934c7`
 * (`math/rigid_transform.h`).
 *
 * @reference [Drake](https://github.com/RobotLocomotion/drake): the product
 */
export function compose(
  parent: IAutoMovieTransform,
  child: IAutoMovieTransform,
): IAutoMovieTransform {
  const frame: IAutoMovieRigidTransform = prepareCompose({
    position: parent.translation,
    rotation: parent.rotation,
  })({ position: child.translation, rotation: child.rotation });
  return of(frame.position, frame.rotation, { ...child.scale });
}
