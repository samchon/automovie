import type { IAutoMovieModelDeclaration, IAutoMovieModelEllipticArc } from "@automovie/interface";

/** The eight flats of the gathered roll, each tangent at the stated radius. */
export function rollSection<D extends string>(
  center: IAutoMovieModelDeclaration.IBind<number, D>,
  radius: IAutoMovieModelDeclaration.IBind<number, D>,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelEllipticArc, D> {
  return {
    center: { x: center, y: 0 },
    radii: { x: radius, y: radius },
    from: -22.5,
    to: 337.5,
    segments: 8,
    touch: "face",
  };
}
