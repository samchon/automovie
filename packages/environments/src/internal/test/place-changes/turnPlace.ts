import type { IAutoMovieEnvironmentDeclaration, IAutoMovieVector3 } from "@automovie/interface";

/** Turn a whole place about the vertical by degrees, and move it. */
export function turnPlace(
  declaration: IAutoMovieEnvironmentDeclaration,
  degrees: number,
  position: IAutoMovieVector3 = { x: 0, y: 0, z: 0 },
): IAutoMovieEnvironmentDeclaration {
  if (declaration.frame) throw new RangeError("The place already states where it stands.");
  const half: number = (degrees * Math.PI) / 360;
  return {
    ...declaration,
    frame: {
      position,
      rotation: { x: 0, y: Math.sin(half), z: 0, w: Math.cos(half) },
    },
  };
}
