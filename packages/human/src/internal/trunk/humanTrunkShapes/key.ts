import type { IAutoMovieHumanTrunkKey, IAutoMovieHumanTrunkShapes } from "@automovie/interface";

export function key(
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
