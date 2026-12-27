import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { weldDistance } from "../mesh-topology/weldDistance";

/**
 * Spread points over the flat area within a rim, as far apart as the points
 * that already stand.
 *
 * The middle of the rim comes first. Then the place farthest from every point
 * follows, among those half a spacing apart on the lines from the middle to the
 * rim, until none is a spacing away. A rim narrower than the spacing holds its
 * middle alone.
 *
 * @param rim Points of one plane, `[x, y, z, ...]`.
 * @param centres The points that stand, laid out alike.
 * @param spacing The distance to keep.
 * @returns The added points, laid out alike.
 */
export function spreadCap(
  rim: readonly number[],
  centres: readonly number[],
  spacing: number,
): number[] {
  const middle: number[] = [0, 0, 0];
  rim.forEach((value: number, i: number): void => {
    middle[i % 3] = middle[i % 3]! + (3 * value) / rim.length;
  });
  const places: number[][] = [];
  for (let i: number = 0; i < rim.length; i += 3) {
    const way: number[] = middle.map(
      (from: number, k: number): number => rim[i + k]! - from,
    );
    const long: number = hypotBinary64(way[0]!, way[1]!, way[2]!);
    for (let at: number = spacing / 2; at < long; at += spacing / 2)
      places.push(middle.map((from: number, k: number): number => from + (at / long) * way[k]!));
  }
  const nearest: number[] = places.map((place: readonly number[]): number => {
    let least: number = distance(place, middle);
    for (let c: number = 0; c < centres.length; c += 3)
      least = Math.min(least, distance(place, centres.slice(c, c + 3)));
    return least;
  });
  /** Places as far within the rounding of their coordinates count as equal. */
  const near: number = weldDistance(
    [...rim, ...centres].reduce(
      (most, value) => Math.max(most, Math.abs(value)),
      0,
    ),
  );
  const added: number[] = [...middle];
  for (;;) {
    let far: number = 0;
    nearest.forEach((least: number, i: number): void => {
      // The first of several equal ones is taken.
      if (least > nearest[far]! + near) far = i;
    });
    if (places.length === 0 || nearest[far]! < spacing - near) return added;
    const next: readonly number[] = places[far]!;
    added.push(...next);
    places.forEach((place: readonly number[], i: number): void => {
      nearest[i] = Math.min(nearest[i]!, distance(place, next));
    });
  }
}

function distance(a: readonly number[], b: readonly number[]): number {
  return hypotBinary64(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
}
