import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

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
      position: AutoMovieEngineVector3.add(
        base.position,
        AutoMovieEngineQuaternion.rotateVector(base.rotation, offset.position),
      ),
      rotation: AutoMovieEngineQuaternion.multiply(
        base.rotation,
        offset.rotation,
      ),
    });
  return (base: IAutoMovieRigidTransform): IAutoMovieRigidTransform => ({
    position: AutoMovieEngineVector3.add(base.position, offset.position),
    rotation: AutoMovieEngineQuaternion.multiply(
      base.rotation,
      offset.rotation,
    ),
  });
}
