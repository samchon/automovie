import type { IImplicitSheet } from "./IImplicitSheet";

/**
 * Join one region's triangles into a graph of points with closed rings.
 *
 * The mean value coordinates of Floater, "Mean value coordinates" (2003),
 * equation 2.2, place a point among its ring: neighbour `j` counts
 * `(tan(a / 2) + tan(b / 2)) / r_j`, with the angles `a` and `b` beside it and
 * its distance `r_j`. The ring is read in the plane across the point's rest
 * normal. A point whose ring folds back over itself there has no positive
 * coordinates and takes none.
 *
 * @param positions Rest positions, metres.
 * @param triangles The region's triangles as vertex triples.
 * @param weld Each mesh vertex's place number, equal at one rest place.
 */
export function prepareImplicitSheet(
  positions: ArrayLike<number>,
  triangles: ArrayLike<number>,
  weld: ArrayLike<number>,
): IImplicitSheet {
  const pointOf: Map<number, number> = new Map();
  const copies: number[][] = [];
  const places: Map<number, number> = new Map();
  // Each point's corner turns the next neighbour after a given one.
  const next: Map<number, number>[] = [];
  const point = (v: number): number => {
    let at: number | undefined = pointOf.get(v);
    if (at !== undefined) return at;
    at = places.get(weld[v]!);
    if (at === undefined) {
      at = copies.length;
      places.set(weld[v]!, at);
      copies.push([]);
      next.push(new Map());
    }
    copies[at]!.push(v);
    pointOf.set(v, at);
    return at;
  };
  for (let t: number = 0; t < triangles.length; t += 3) {
    const a: number = point(triangles[t]!);
    const b: number = point(triangles[t + 1]!);
    const c: number = point(triangles[t + 2]!);
    if (a === b || b === c || c === a) continue;
    next[a]!.set(b, c);
    next[b]!.set(c, a);
    next[c]!.set(a, b);
  }
  for (const list of copies) list.sort((a: number, b: number): number => a - b);
  const rings: number[][] = next.map(closeRing);
  const shares: number[][] = rings.map((ring: number[], p: number): number[] => {
    const found: number[] | null = meanValues(p, ring);
    if (found === null) ring.length = 0;
    return found ?? [];
  });
  return { pointOf, copies, rings, shares };

  /** Follow the corners once around, or give none for an open ring. */
  function closeRing(turns: Map<number, number>): number[] {
    const [start]: number[] = [...turns.keys()];
    const ring: number[] = [];
    let at: number | undefined = start;
    while (at !== undefined && ring.length < turns.size) {
      ring.push(at);
      at = turns.get(at);
      if (at === start) break;
    }
    return at === start && ring.length === turns.size && ring.length > 2
      ? ring
      : [];
  }

  function meanValues(p: number, ring: readonly number[]): number[] | null {
    const count: number = ring.length;
    if (count === 0) return null;
    const o: number = 3 * copies[p]![0]!;
    const arms: number[][] = ring.map((q: number): number[] => {
      const v: number = 3 * copies[q]![0]!;
      return [0, 1, 2].map(
        (k: number): number => positions[v + k]! - positions[o + k]!,
      );
    });
    const normal: number[] = [0, 0, 0];
    arms.forEach((u: number[], i: number): void => {
      const w: number[] = arms[(i + 1) % count]!;
      normal[0]! += u[1]! * w[2]! - u[2]! * w[1]!;
      normal[1]! += u[2]! * w[0]! - u[0]! * w[2]!;
      normal[2]! += u[0]! * w[1]! - u[1]! * w[0]!;
    });
    const length: number = Math.hypot(normal[0]!, normal[1]!, normal[2]!);
    if (length === 0) return null;
    for (const arm of arms) {
      const height: number =
        (arm[0]! * normal[0]! + arm[1]! * normal[1]! + arm[2]! * normal[2]!) /
        length ** 2;
      for (let k: number = 0; k < 3; ++k) arm[k] = arm[k]! - height * normal[k]!;
    }
    const sizes: number[] = arms.map((arm: number[]): number =>
      Math.hypot(arm[0]!, arm[1]!, arm[2]!),
    );
    const halves: number[] = arms.map((u: number[], i: number): number => {
      const j: number = (i + 1) % count;
      const w: number[] = arms[j]!;
      const across: number =
        ((u[1]! * w[2]! - u[2]! * w[1]!) * normal[0]! +
          (u[2]! * w[0]! - u[0]! * w[2]!) * normal[1]! +
          (u[0]! * w[1]! - u[1]! * w[0]!) * normal[2]!) /
        length;
      const along: number = u[0]! * w[0]! + u[1]! * w[1]! + u[2]! * w[2]!;
      // tan(a / 2) = sin a / (1 + cos a).
      return across / (sizes[i]! * sizes[j]! + along);
    });
    if (!halves.every((half: number): boolean => half > 0 && Number.isFinite(half)))
      return null;
    const raw: number[] = sizes.map(
      (size: number, i: number): number =>
        (halves[(i + count - 1) % count]! + halves[i]!) / size,
    );
    const sum: number = raw.reduce((a: number, b: number): number => a + b, 0);
    return raw.map((share: number): number => share / sum);
  }
}
