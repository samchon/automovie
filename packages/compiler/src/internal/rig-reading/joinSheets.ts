import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILaidSheet } from "./ILaidSheet";
import type { ISheetForm } from "./ISheetForm";

/**
 * Join thin pieces that stand edge on edge, such as those of a wall, to one mesh in space.
 *
 * Corners of the middle planes that lie within the thickness of each other are one point, as
 * the planes of two pieces that meet at an angle miss each other by no more. A corner that lies
 * so near to a side of another piece divides that side. Each piece is then a fan about its
 * middle, and every edge longer than a cell is halved until none is left. An edge is halved for
 * both of its triangles, so no gap opens between two pieces.
 *
 * All triangles run the same way around, as far as the shape has two sides.
 *
 * @returns `null` where the pieces do not hang together, or where more than two of them
 *   meet at an edge.
 */
export function joinSheets(
  forms: readonly ISheetForm[],
  cell: number,
): Pick<ILaidSheet, "points" | "pieces"> | null {
  const near: number = Math.max(...forms.map((form) => form.thickness));
  const corners: IAutoMovieVector3[][] = [];
  const outlines: readonly (readonly number[])[] = forms.map(({ origin, along, across, outline }) => {
    const ring: readonly number[] = outline.map(({ x, z }) =>
      meet(AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.addScaled(origin, along, x), across, z)));
    return ring.filter((point, index) => point !== ring[(index + 1) % ring.length] && ring.indexOf(point) === index);
  });
  const points: IAutoMovieVector3[] = corners.map(AutoMovieGeometryVector3.mean);
  let triangles: readonly ITriangle[] = outlines.flatMap((outline, piece) => fan(divide(outline), piece));
  while (triangles.some(isLong)) triangles = halve(triangles);
  const turned: readonly ITriangle[] | null = turn(triangles);
  return turned === null ? null : {
    points,
    pieces: forms.map((form, piece) => ({
      form,
      triangles: Uint32Array.from(turned.filter((one) => one.piece === piece).flatMap((one) => one.corners)),
    })),
  };

  /** The number of the point at a corner, new where none is near. */
  function meet(place: IAutoMovieVector3): number {
    const known: number = corners.findIndex(([first]) => AutoMovieGeometryVector3.distance(first!, place) <= near);
    if (known === -1) return corners.push([place]) - 1;
    corners[known]!.push(place);
    return known;
  }

  /** Put the corners of other pieces that lie on a side of an outline into it. */
  function divide(outline: readonly number[]): readonly number[] {
    return outline.flatMap((from, index): readonly number[] => {
      const start: IAutoMovieVector3 = points[from]!;
      const side: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(points[outline[(index + 1) % outline.length]!]!, start);
      const square: number = AutoMovieGeometryVector3.dot(side, side);
      const between: readonly (readonly [share: number, point: number])[] = points.flatMap((place, point) => {
        if (outline.includes(point)) return [];
        const share: number = AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(place, start), side) / square;
        return share > 0 && share < 1 &&
          AutoMovieGeometryVector3.distance(place, AutoMovieGeometryVector3.addScaled(start, side, share)) <= near
          ? [[share, point] as const]
          : [];
      });
      return [from, ...[...between].sort(([a], [b]) => a - b).map(([, point]) => point)];
    });
  }

  function fan(outline: readonly number[], piece: number): readonly ITriangle[] {
    if (outline.length < 3) return [];
    if (outline.length === 3) return [{ piece, corners: [outline[0]!, outline[1]!, outline[2]!] }];
    const middle: number = points.push(AutoMovieGeometryVector3.mean(outline.map((point) => points[point]!))) - 1;
    return outline.map((point, index): ITriangle => ({
      piece,
      corners: [middle, point, outline[(index + 1) % outline.length]!],
    }));
  }

  function lengthOf(a: number, b: number): number {
    return AutoMovieGeometryVector3.distance(points[a]!, points[b]!);
  }

  function isLong({ corners: [a, b, c] }: ITriangle): boolean {
    return Math.max(lengthOf(a, b), lengthOf(b, c), lengthOf(c, a)) > cell;
  }

  /** Halve every long edge once. */
  function halve(before: readonly ITriangle[]): readonly ITriangle[] {
    const middles: Map<string, number> = new Map();
    const middleOf = (a: number, b: number): number | null => {
      if (lengthOf(a, b) <= cell) return null;
      const key: string = keyOf(a, b);
      const known: number | undefined = middles.get(key);
      if (known !== undefined) return known;
      const made: number = points.push(AutoMovieGeometryVector3.mean([points[a]!, points[b]!])) - 1;
      middles.set(key, made);
      return made;
    };
    return before.flatMap(({ piece, corners: [a, b, c] }): readonly ITriangle[] => {
      const middle: readonly (number | null)[] = [middleOf(a, b), middleOf(b, c), middleOf(c, a)];
      const cut: number = middle.filter((one) => one !== null).length;
      const parts = (): readonly ITriangle["corners"][] => {
        if (cut === 0) return [[a, b, c]];
        const [ab, bc, ca] = middle;
        if (cut === 3) return [[a, ab!, ca!], [ab!, b, bc!], [ca!, bc!, c], [ab!, bc!, ca!]];
        // Turn the triangle so that its first edge is halved, and with two halved edges its last is not.
        const first: number = cut === 1
          ? middle.findIndex((one) => one !== null)
          : (middle.indexOf(null) + 1) % 3;
        const ring: ITriangle["corners"] = [a, b, c];
        const [p, q, r] = [ring[first]!, ring[(first + 1) % 3]!, ring[(first + 2) % 3]!];
        const pq: number = middle[first]!;
        if (cut === 1) return [[p, pq, r], [pq, q, r]];
        const qr: number = middle[(first + 1) % 3]!;
        return lengthOf(p, qr) <= lengthOf(pq, r)
          ? [[pq, q, qr], [p, pq, qr], [p, qr, r]]
          : [[pq, q, qr], [p, pq, r], [pq, qr, r]];
      };
      return parts().map((own) => ({ piece, corners: own }));
    });
  }
}

/** Turn all triangles the same way around as the first one, or `null` where they are no one sheet. */
function turn(triangles: readonly ITriangle[]): readonly ITriangle[] | null {
  const sides: Map<string, number[]> = new Map();
  for (const [index, { corners }] of triangles.entries())
    for (const key of keysOf(corners)) {
      const own: number[] = sides.get(key) ?? [];
      own.push(index);
      if (own.length > 2) return null;
      sides.set(key, own);
    }
  const turned: Map<number, ITriangle> = new Map(triangles.slice(0, 1).map((one) => [0, one]));
  // A map gives entries that are added while it is read.
  for (const [index, { corners }] of turned)
    for (const [side, key] of keysOf(corners).entries()) {
      const next: number | undefined = sides.get(key)!.find((one) => one !== index);
      if (next === undefined || turned.has(next)) continue;
      const { piece, corners: [a, b, c] }: ITriangle = triangles[next]!;
      const from: number = corners[side]!;
      const to: number = corners[(side + 1) % 3]!;
      // Two triangles that run the same way pass their edge in opposite ways.
      const against: boolean = [[a, b], [b, c], [c, a]].some(([p, q]) => p === from && q === to);
      turned.set(next, { piece, corners: against ? [a, c, b] : [a, b, c] });
    }
  return turned.size === 0 || turned.size < triangles.length ? null : [...turned.values()];
}

function keysOf([a, b, c]: ITriangle["corners"]): readonly string[] {
  return [keyOf(a, b), keyOf(b, c), keyOf(c, a)];
}

function keyOf(a: number, b: number): string {
  return `${Math.min(a, b)},${Math.max(a, b)}`;
}

/** A triangle of one of the pieces. */
interface ITriangle {
  /** Number of the piece. */
  readonly piece: number;

  /** Numbers of its points. */
  readonly corners: readonly [number, number, number];
}
