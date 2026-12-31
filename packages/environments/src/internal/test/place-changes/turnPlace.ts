import type { IAutoMovieEnvironmentDeclaration, IAutoMovieVector3 } from "@automovie/interface";

/**
 * Turn a whole place about the vertical, and move it.
 *
 * @param halfTangent Tangent of half the turn, so that 1 is a quarter turn.
 */
export function turnPlace(
  declaration: IAutoMovieEnvironmentDeclaration,
  halfTangent: number,
  position: IAutoMovieVector3 = { x: 0, y: 0, z: 0 },
): IAutoMovieEnvironmentDeclaration {
  if (declaration.frame) throw new RangeError("The place already states where it stands.");
  const cosine: number = 1 / Math.sqrt(1 + halfTangent * halfTangent);
  return {
    ...declaration,
    frame: {
      position,
      rotation: { x: 0, y: halfTangent * cosine, z: 0, w: cosine },
    },
  };
}
