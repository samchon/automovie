import type { AutoMovieHumanF1Divide } from "../../../generation/AutoMovieHumanF1Divide";

/**
 * How far a point stands outside a part's own skin, mm, positive outside: the greatest of the part's surfaces' distances past them
 * on the neighbour's side, each read inside its region; outside a surface's region its near parts keep the point and its far parts
 * do not. A part no surface names keeps everything.
 *
 * @evidence contracts/development/implementation.md#principled-implementation A part keeps the intersection of its sides; the greatest signed distance to a neighbour's side is positive exactly outside that intersection.
 * @evidence contracts/development/implementation.md#clear-and-simple-structure One filter and one maximum.
 * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts The same closures serve both neighbours, with opposite signs and no margin.
 * @evidence contracts/development/implementation.md#efficient-algorithms Linear in the surfaces that name the part.
 * @evidence contracts/development/implementation.md#reuse-equivalent-work The surfaces are filtered once per part.
 * @evidence contracts/development/implementation.md#bound-retention-and-release-resources The closure borrows the surfaces.
 * @evidence contracts/development/common.md#meaningful-documentation States the sign and the unit.
 */
export function humanF1DivideOutside(surfaces: readonly AutoMovieHumanF1Divide.ISurface[], name: string): (p: AutoMovieHumanF1Divide.V) => number {
  const mine: IOutsideMineItem[] = surfaces.flatMap(
    (surface: AutoMovieHumanF1Divide.ISurface): { surface: AutoMovieHumanF1Divide.ISurface; sign: number }[] => (surface.near.includes(
      name,
    )
      ? [{ surface, sign: 1 }]
      : surface.far.includes(name)
        ? [{ surface, sign: -1 }]
        : []),
  );
  return (p: AutoMovieHumanF1Divide.V): number => Math.max(
    -Infinity,
    ...mine.map(({ surface, sign }: { surface: AutoMovieHumanF1Divide.ISurface; sign: number }): number => (surface.within === undefined || surface.within(p) ? sign * surface.side(p) : sign < 0 ? Infinity : -Infinity)),
  );
}

interface IOutsideMineItem {
  surface: AutoMovieHumanF1Divide.ISurface;
  sign: number;
}
