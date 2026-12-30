import type { IAutoMovieTransform } from "@automovie/interface";

import { multiply } from "../../rotation/quaternion/multiply";
import { normalize } from "../../rotation/quaternion/normalize";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { add } from "../../vectors/vector3/add";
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
  return of(
    add(parent.translation, rotateVector(parent.rotation, child.translation)),
    normalize(multiply(parent.rotation, child.rotation)),
    { ...child.scale },
  );
}
