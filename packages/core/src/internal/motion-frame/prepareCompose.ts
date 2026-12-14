import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { AutoMovieCoreQuaternion } from "../../math/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/AutoMovieCoreVector3";

/**
 * An offset composed on its base. In `of` axes the translation turns with the
 * base; in `world` axes it does not. The rotation composes after the base's in
 * both, as A3's frame contract states (G23).
 */
export function prepareCompose(
  offset: IAutoMovieRigidTransform,
  axes: "of" | "world",
): (base: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
  if (axes === "of")
    return (base: IAutoMovieRigidTransform): IAutoMovieRigidTransform => ({
      position: AutoMovieCoreVector3.add(
        base.position,
        AutoMovieCoreQuaternion.rotateVector(base.rotation, offset.position),
      ),
      rotation: AutoMovieCoreQuaternion.multiply(
        base.rotation,
        offset.rotation,
      ),
    });
  return (base: IAutoMovieRigidTransform): IAutoMovieRigidTransform => ({
    position: AutoMovieCoreVector3.add(base.position, offset.position),
    rotation: AutoMovieCoreQuaternion.multiply(
      base.rotation,
      offset.rotation,
    ),
  });
}
