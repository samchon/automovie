import type { IHumanDivide } from "./IHumanDivide";

/**
 * Compile the active half-spaces for one named part. Positive distances in
 * millimetres are outside. Beyond a local cut, only its near part owns skin.
 * An unrelated part has no constraints and keeps every point.
 */
export function humanDivideOutside(
  surfaces: readonly IHumanDivide.ISurface[],
  name: string,
): (point: IHumanDivide.V) => number {
  const cuts: [IHumanDivide.ISurface, number][] = [];
  for (const surface of surfaces) {
    if (surface.near.includes(name)) cuts.push([surface, 1]);
    else if (surface.far.includes(name)) cuts.push([surface, -1]);
  }
  return (point: IHumanDivide.V): number => {
    let worst: number = -Infinity;
    for (const [surface, sign] of cuts) {
      if (surface.within && !surface.within(point)) {
        if (sign < 0) return Infinity;
        continue;
      }
      worst = Math.max(worst, sign * surface.side(point));
    }
    return worst;
  };
}
