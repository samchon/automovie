import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISheetForm } from "./ISheetForm";
import type { ISheetLevels } from "./ISheetLevels";
import { flatOf } from "./flatOf";

/**
 * Read which straight holds cross a whole flat sheet along one of its threads, so that its mesh can
 * have a row or a column on them and its steps stay equal on either side.
 *
 * A hold on a side of the outline needs none, since the mesh has a row there. Along the second thread
 * only a rectangle has straight columns.
 *
 * @param lines Ends of the holds in the plane of the form, as `flatOf` gives them.
 * @param width Metres within which a hold lies on a line or reaches a side.
 */
export function readSheetLevels(
  { origin, along, across, outline }: ISheetForm,
  lines: readonly (readonly IAutoMovieVector3[])[],
  width: number,
): ISheetLevels {
  const base: IAutoMovieVector3 = flatOf({ along, across }, origin);
  const [left, right] = spanOf(outline.map(({ x }: IAutoMovieVector3): number => x));
  const [least, most] = spanOf(outline.map(({ z }: IAutoMovieVector3): number => z));
  const square: boolean = outline.every(
    ({ x, z }: IAutoMovieVector3): boolean =>
      Math.min(x - left, right - x) <= width &&
      Math.min(z - least, most - z) <= width,
  );
  const x: number[] = [];
  const z: number[] = [];
  for (const line of lines) {
    const xs: readonly [number, number] = spanOf(
      line.map((end: IAutoMovieVector3): number => end.x - base.x),
    );
    const zs: readonly [number, number] = spanOf(
      line.map((end: IAutoMovieVector3): number => end.z - base.z),
    );
    if (zs[1] - zs[0] <= width) {
      const level: number = (zs[0] + zs[1]) / 2;
      const chord: readonly [number, number] | null = chordAt(outline, level);
      if (chord !== null && xs[0] <= chord[0] + width && xs[1] >= chord[1] - width)
        put(z, level, least, most);
    } else if (
      square &&
      xs[1] - xs[0] <= width &&
      zs[0] <= least + width &&
      zs[1] >= most - width
    )
      put(x, (xs[0] + xs[1]) / 2, left, right);
  }
  return { x, z };

  function put(levels: number[], level: number, low: number, high: number): void {
    if ([low, high, ...levels].every((one: number): boolean => Math.abs(one - level) > width))
      levels.push(level);
  }
}

function spanOf(values: readonly number[]): readonly [number, number] {
  return [Math.min(...values), Math.max(...values)];
}

/** Where a line of constant `z` crosses a convex outline, or `null` when it runs along a side or passes by. */
function chordAt(
  outline: readonly IAutoMovieVector3[],
  z: number,
): readonly [number, number] | null {
  const ends: readonly number[] = outline.flatMap(
    (a: IAutoMovieVector3, index: number): readonly number[] => {
      const b: IAutoMovieVector3 = outline[(index + 1) % outline.length]!;
      return Math.min(a.z, b.z) <= z && z <= Math.max(a.z, b.z) && a.z !== b.z
        ? [a.x + ((b.x - a.x) * (z - a.z)) / (b.z - a.z)]
        : [];
    },
  );
  return ends.length === 0 ? null : spanOf(ends);
}
