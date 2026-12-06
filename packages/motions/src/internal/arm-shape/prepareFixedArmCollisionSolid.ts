import {
  AutoMovieEnginePhysics,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
import type { IAutoMovieMotionHumanArmGeometry } from "@automovie/interface";

/**
 * Read the world support points of a fixed waypoint shape. The prepared
 * placement owns their lifetime; changing arm coordinates only moves the
 * opposing solid. A shape failure is reported when a certificate uses it.
 */
export function prepareFixedArmCollisionSolid(
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
  index: number,
): () => AutoMovieEnginePhysicsGjkTypes.ISolid {
  const shape: IAutoMovieMotionHumanArmGeometry.IShape = frame.shapes[index]!;
  try {
    const solid: AutoMovieEnginePhysicsGjkTypes.ISolid =
      AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape.shape)(
        shape.pose,
      );
    return (): AutoMovieEnginePhysicsGjkTypes.ISolid => solid;
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
}
