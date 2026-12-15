import type { AutoMovieHumanF1Divide } from "../../../generation/f1/AutoMovieHumanF1Divide";

/**
 * How far a point stands outside a part's own skin, mm, positive outside: the greatest of the part's surfaces' distances past them
 * on the neighbour's side, each read inside its region; outside a surface's region its near parts keep the point and its far parts
 * do not. A part no surface names keeps everything.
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
