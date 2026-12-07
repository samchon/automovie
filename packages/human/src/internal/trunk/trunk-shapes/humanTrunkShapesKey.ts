import type {
  IAutoMovieHumanTrunkKey,
  IAutoMovieHumanTrunkShapes,
} from "@automovie/interface";

/**
 * A key from a shape.
 *
 * @param y Height of the station, mm.
 * @param width Half width at the station, mm.
 * @param shape The station's shape.
 * @param stature Stature in calibration millimetres.
 * @param anterior Lateral share of the anterior axillary guide.
 * @returns The key.
 */
export function humanTrunkShapesKey(
  y: number,
  width: number,
  shape: IAutoMovieHumanTrunkShapes.IShape,
  stature: number,
  anterior: number,
): IAutoMovieHumanTrunkKey {
  const depth: number = shape.depthRatio * 2 * width;
  const middle: number = shape.middle * stature;

  return {
    y,
    width,
    middle,
    front: middle + shape.frontShare * depth,
    back: middle - (1 - shape.frontShare) * depth,
    squareFront: shape.squareFront,
    squareBack: shape.squareBack,
    anterior,
  };
}
