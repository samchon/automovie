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
 * Read a fixed waypoint's support points when a certificate needs them.
 *
 * Keep the placed solid or its structural failure for this waypoint reader.
 * Other poses can share the shape's unplaced support point preparation.
 */
export function prepareFixedArmCollisionSolid(
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
  index: number,
): () => AutoMovieEnginePhysicsGjkTypes.ISolid {
  let read: (() => AutoMovieEnginePhysicsGjkTypes.ISolid) | undefined;
  return (): AutoMovieEnginePhysicsGjkTypes.ISolid => {
    if (read === undefined) {
      try {
        const shape: IAutoMovieMotionHumanArmGeometry.IShape = frame.shapes[index]!;
        let place: ReturnType<typeof AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid> | undefined =
          GJK_SOLID_BY_SHAPE.get(shape.shape);
        if (place === undefined) {
          place = AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape.shape);
          GJK_SOLID_BY_SHAPE.set(shape.shape, place);
        }
        const solid: AutoMovieEnginePhysicsGjkTypes.ISolid = place(shape.pose);
        read = (): AutoMovieEnginePhysicsGjkTypes.ISolid => solid;
      } catch (error: unknown) {
        read = (): never => {
          throw error;
        };
      }
    }
    return read();
  };
}
