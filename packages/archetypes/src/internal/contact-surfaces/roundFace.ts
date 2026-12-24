import type {
  IAutoMovieModelDeclaration,
  IAutoMovieRigSurfacePatch,
} from "@automovie/interface";

import { circlePoints } from "./circlePoints";

/**
 * A round flat face about the origin of its contact. A polygon of `n` corners
 * misses its circle by `1 − cos(π / n)` of the radius, here 1.9 %.
 */
export function roundFace<D extends string>(
  radius: IAutoMovieModelDeclaration.IBind<number, D>,
): IAutoMovieModelDeclaration.IBind<IAutoMovieRigSurfacePatch, D> {
  return { type: "patch", outline: circlePoints(radius, CORNERS) };
}

/** Corners of the polygon that stands for a round face. */
const CORNERS: number = 16;
