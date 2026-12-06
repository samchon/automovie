import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A rectangle's corners in a stack-top's plane, centred.
 *
 * @param width Along `X`, metres.
 * @param depth Along `Z`, metres.
 * @returns Four corners.
 */
export function rectangleApplianceConstruction(width: number, depth: number): IAutoMovieVector3[] {
  return [
    AutoMovieEngineVector3.create(-width / 2, 0, -depth / 2),
    AutoMovieEngineVector3.create(width / 2, 0, -depth / 2),
    AutoMovieEngineVector3.create(width / 2, 0, depth / 2),
    AutoMovieEngineVector3.create(-width / 2, 0, depth / 2),
  ];
}
