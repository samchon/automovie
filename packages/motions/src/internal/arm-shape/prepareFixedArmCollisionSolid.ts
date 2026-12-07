import {
  AutoMovieEnginePhysics,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMoviePhysicalShape,
} from "@automovie/interface";

const GJK_SOLID_BY_SHAPE: WeakMap<
  IAutoMoviePhysicalShape,
  ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid>
> = new WeakMap();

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
    let reader:
      | ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid>
      | undefined = GJK_SOLID_BY_SHAPE.get(shape.shape);
    if (reader === undefined) {
      reader = AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape.shape);
      GJK_SOLID_BY_SHAPE.set(shape.shape, reader);
    }
    const solid: AutoMovieEnginePhysicsGjkTypes.ISolid = reader(shape.pose);
    return (): AutoMovieEnginePhysicsGjkTypes.ISolid => solid;
  } catch (error) {
    return (): never => {
      throw error;
    };
  }
}
