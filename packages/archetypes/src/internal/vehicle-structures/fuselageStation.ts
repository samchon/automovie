import type {
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A rectangular fuselage station's four corners, for a convex body through two
 * or more stations along `Z`.
 *
 * @param z The station along the body.
 * @param low The floor's height.
 * @param high The top's height.
 * @param half The half-width across `X`.
 * @returns The corners at the station.
 */
export function fuselageStation<D extends string>(
  z: IAutoMovieModelDeclaration.IBind<number, D>,
  low: IAutoMovieModelDeclaration.IBind<number, D>,
  high: IAutoMovieModelDeclaration.IBind<number, D>,
  half: IAutoMovieModelDeclaration.IBind<number, D>,
): IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, D>[] {
  const right: IAutoMovieModelDeclaration.IArithmetic<D> = {
    operator: "*",
    left: -1,
    right: half,
  };
  return [
    { x: right, y: low, z },
    { x: half, y: low, z },
    { x: half, y: high, z },
    { x: right, y: high, z },
  ];
}
