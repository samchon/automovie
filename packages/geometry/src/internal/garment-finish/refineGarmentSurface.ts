import type { IGarmentStencil } from "./IGarmentStencil";
import type { IGarmentSurface } from "./IGarmentSurface";
import { garmentLineKey } from "./garmentLineKey";
import { refineGarmentSites } from "./refineGarmentSites";
import { cosBinary64 } from "../binary64/binary64Operations";

/**
 * Divide every face of a cloth into four and bend the new points to the curve around them.
 *
 * The solved points stay where they are, so a cloth that was clear of the skin at its
 * points is not drawn into a rounded limb, as an averaging rule would draw it. Lines that
 * bound the cloth or fold it follow the points along them alone, and end at its corners.
 *
 * Difference from the source: beside a bounding or folded line, where its rule needs
 * points that do not exist, the rule of the other end is used, and between two such ends
 * the middle.
 *
 * @reference Zorin, Schröder and Sweldens, "Interpolating Subdivision for Meshes with
 *   Arbitrary Topology" (1996), section 3: the ten point rule with `w = 0`, the rules for
 *   other valences and the four point rule of boundaries.
 */
export function refineGarmentSurface(surface: IGarmentSurface): {
  surface: IGarmentSurface;
  /** Where each new point lies, in the order of the points after the old ones. */
  added: readonly IGarmentStencil[];
  /** The ends of the line that each new point divides. */
  divided: readonly (readonly [number, number])[];
} {
  const { points, flat, indices, count, creases, corners } = surface;
  /** The point across each directed line, on its left. */
  const across: Map<string, number[]> = new Map();
  for (let i: number = 0; i < indices.length; i += 3)
    for (let k: number = 0; k < 3; ++k) {
      const [a, b, c]: [number, number, number] = [
        indices[i + k]!,
        indices[i + (k + 1) % 3]!,
        indices[i + (k + 2) % 3]!,
      ];
      const key: string = garmentLineKey(points[a]!, points[b]!);
      const found: number[] | undefined = across.get(key);
      if (found) found.push(points[c]!);
      else across.set(key, [points[c]!]);
    }
  /** Lines with one smooth surface on both sides, and the lines that end it. */
  const smooth = (key: string): boolean => across.get(key)!.length === 2 &&
    !creases.has(key);
  const ends: Map<number, number[]> = new Map();
  for (const key of across.keys()) {
    if (smooth(key)) continue;
    const [a, b]: number[] = key.split(":").map(Number);
    for (const [from, to] of [
      [a!, b!],
      [b!, a!],
    ] as const) {
      const list: number[] | undefined = ends.get(from);
      if (list) list.push(to);
      else ends.set(from, [to]);
    }
  }
  /** The point after `at` on a line that comes from `from` and runs on smoothly. */
  const onward = (from: number, at: number): number | null => {
    const others: number[] = ends.get(at)!;
    if (others.length !== 2 || corners.has(at)) return null;
    return others[0] === from ? others[1]! : others[0]!;
  };
  /** The points around an inner one, starting at `from`, in one turning direction. */
  const around = (at: number, from: number): number[] | null => {
    if (ends.has(at)) return null;
    const ring: number[] = [from];
    let before: number = -1;
    for (let now: number = from; ;) {
      const [left, right]: number[] = across.get(garmentLineKey(at, now))!;
      const next: number = left === before ? right! : left!;
      if (next === from) return ring.length < 3 ? null : ring;
      if (ring.length > across.size) return null;
      ring.push(next);
      before = now;
      now = next;
    }
  };

  const added: IGarmentStencil[] = [];
  const divided: [number, number][] = [];
  const middles: Map<string, number> = new Map();
  for (const [key, opposite] of across) {
    const [a, b] = key.split(":").map(Number) as [number, number];
    middles.set(key, count + added.length);
    divided.push([a, b]);
    if (!smooth(key)) {
      added.push(
        gather([...reach(a, onward(b, a), b), ...reach(b, onward(a, b), a)]),
      );
      continue;
    }
    const [first, second] = [around(a, b), around(b, a)];
    if (first?.length === 6 && second?.length === 6) {
      const wings: [number, number][] = [first[2]!, first[4]!, second[2]!, second[4]!].map(
        (wing) => [wing, -1 / 16],
      );
      added.push(
        gather([
          [a, 1 / 2],
          [b, 1 / 2],
          ...opposite.map((one): [number, number] => [one, 1 / 8]),
          ...wings,
        ]),
      );
      continue;
    }
    const rules: [number, number][][] = [];
    // A regular end gives way to an irregular one, whose rule is made for it.
    if (first && (first.length !== 6 || !second)) rules.push(turn(a, first));
    if (second && (second.length !== 6 || !first)) rules.push(turn(b, second));
    if (!rules.length) rules.push([[a, 1 / 2], [b, 1 / 2]]);
    added.push(
      gather(
        rules.flatMap((rule) =>
          rule.map(([point, weight]): [number, number] => [
            point,
            weight / rules.length,
          ]),
        ),
      ),
    );
  }

  const nextPoints: number[] = [...points];
  const nextFlat: number[] = [...flat];
  const nextIndices: number[] = [];
  const nextCreases: Set<string> = new Set();
  for (const key of creases) {
    const middle: number | undefined = middles.get(key);
    if (middle === undefined) continue;
    for (const end of key.split(":"))
      nextCreases.add(garmentLineKey(Number(end), middle));
  }
  const drawn: Map<string, number> = new Map();
  const divide = (a: number, b: number): number => {
    const key: string = garmentLineKey(a, b);
    let vertex: number | undefined = drawn.get(key);
    if (vertex === undefined) {
      vertex =
        nextPoints.push(middles.get(garmentLineKey(points[a]!, points[b]!))!) - 1;
      nextFlat.push(
        (flat[2 * a]! + flat[2 * b]!) / 2,
        (flat[2 * a + 1]! + flat[2 * b + 1]!) / 2,
      );
      drawn.set(key, vertex);
    }
    return vertex;
  };
  for (let i: number = 0; i < indices.length; i += 3) {
    const [a, b, c]: [number, number, number] = [
      indices[i]!,
      indices[i + 1]!,
      indices[i + 2]!,
    ];
    const [ab, bc, ca]: [number, number, number] = [
      divide(a, b),
      divide(b, c),
      divide(c, a),
    ];
    nextIndices.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
  }
  return {
    surface: {
      points: nextPoints,
      flat: nextFlat,
      indices: nextIndices,
      count: count + added.length,
      ...(surface.sites && {
        sites: refineGarmentSites(surface.sites, middles, across),
      }),
      creases: nextCreases,
      corners,
    },
    added,
    divided,
  };
}

/** Half of the four point rule at one end. Where the line ends, it runs on straight. */
function reach(
  end: number,
  beyond: number | null,
  other: number,
): [number, number][] {
  return beyond === null
    ? [
        [end, 9 / 16 - 1 / 8],
        [other, 1 / 16],
      ]
    : [
        [end, 9 / 16],
        [beyond, -1 / 16],
      ];
}

/** The rule of an inner point for the middle of its line to the first point of its ring. */
function turn(at: number, ring: readonly number[]): [number, number][] {
  const count: number = ring.length;
  const weights: number[] = count === 3
    ? [5 / 12, -1 / 12, -1 / 12]
    : count === 4
      ? [3 / 8, 0, -1 / 8, 0]
      : ring.map(
          (_, i) => (1 / 4 + cosBinary64(2 * Math.PI * i / count) + cosBinary64(4 * Math.PI * i / count) / 2) / count,
        );
  return [
    [at, 3 / 4],
    ...ring.map((point, i): [number, number] => [point, weights[i]!]),
  ];
}

/** Add up the weights that fall on one point. */
function gather(
  parts: readonly (readonly [number, number])[],
): IGarmentStencil {
  const sums: Map<number, number> = new Map();
  for (const [point, weight] of parts)
    sums.set(point, (sums.get(point) ?? 0) + weight);
  return [...sums];
}
