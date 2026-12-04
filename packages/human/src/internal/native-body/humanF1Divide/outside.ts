import type { V } from "./V";
import type { ISurface } from "./ISurface";

export function outside(surfaces: readonly ISurface[], name: string): (p: V) => number {
  const mine: IOutsideMineItem[] = surfaces.flatMap(
    (surface: ISurface): { surface: ISurface; sign: number }[] => (surface.near.includes(
      name,
    )
      ? [{ surface, sign: 1 }]
      : surface.far.includes(name)
        ? [{ surface, sign: -1 }]
        : []),
  );
  return (p: V): number => Math.max(
    -Infinity,
    ...mine.map(({ surface, sign }: { surface: ISurface; sign: number }): number => (surface.within === undefined || surface.within(p) ? sign * surface.side(p) : sign < 0 ? Infinity : -Infinity)),
  );
}

interface IOutsideMineItem {
  surface: ISurface;
  sign: number;
}
