import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import type { ILaidSheetPiece } from "./ILaidSheetPiece";
import type { ILaidSheetSurface } from "./ILaidSheetSurface";
import type { ISheetForm } from "./ISheetForm";
import { prepareSheetCorners } from "./prepareSheetCorners";

/**
 * Stitch thin flat sheet pieces standing edge-to-edge into one consistently oriented 3D
 * manifold triangle mesh.
 *
 * Corners of the middle planes within the maximum sheet thickness of one another weld to
 * their mean point, and any corner within that tolerance of another piece's edge splits that
 * edge. Each piece is triangulated as a fan about its centroid, then every edge longer than
 * `cell` is bisected across both adjacent triangles until all edges satisfy `length <= cell`.
 * Finally all triangles are oriented consistently across shared edges.
 *
 * @param forms Flat sheet forms in a shared 3D frame.
 * @param cell Maximum target edge length, metres.
 * @returns `null` when the pieces are disconnected or more than two triangles share an edge.
 */
export function joinSheets(
  forms: readonly ISheetForm[],
  cell: number,
): ILaidSheetSurface | null {
  if (forms.length === 0) return null;
  const near: number = Math.max(
    ...forms.map((form: ISheetForm): number => form.thickness),
  );
  const corners: IAutoMovieVector3[][] = [];
  const firsts = prepareSheetCorners(near);
  const outlines: readonly (readonly number[])[] = forms.map(
    ({ origin, along, across, outline }: ISheetForm): readonly number[] => {
      const ring: readonly number[] = outline.map(
        ({ x, z }: IAutoMovieVector3): number =>
          meet(
            AutoMovieGeometryVector3.addScaled(
              AutoMovieGeometryVector3.addScaled(origin, along, x),
              across,
              z,
            ),
          ),
      );
      // A welded run still supplies one corner to the adjoining pieces.
      return [...new Set(ring)];
    },
  );
  const points: IAutoMovieVector3[] = corners.map(
    AutoMovieGeometryVector3.mean,
  );
  const welded = prepareSheetCorners(near);
  points.forEach(welded.add);
  const initial: readonly ITriangle[] = outlines.flatMap(
    (outline: readonly number[], piece: number): readonly ITriangle[] =>
      fan(divide(outline), piece),
  );
  // Classify each initial triangle once and retain only active parents whose
  // edges exceed `cell`; finished triangles can never touch a bisected edge.
  const roots: ITriangleNode[] = initial.map((triangle: ITriangle): ITriangleNode => ({
    piece: triangle.piece,
    corners: triangle.corners,
    children: null,
  }));
  let active: ITriangleNode[] = [];
  for (const node of roots) {
    if (isLong(node)) active.push(node);
  }
  while (active.length > 0) {
    active = halveActive(active);
  }
  const triangles: ITriangle[] = [];
  flattenNodes(roots, triangles);
  const turned: readonly ITriangle[] | null = turn(triangles);
  if (turned === null) return null;
  // Partition in traversal order once. The ordinal within a piece decides
  // which side supplies the weights of a point on a common edge.
  const counts = new Uint32Array(forms.length);
  for (const { piece } of turned) counts[piece]! += 3;
  const pieces = forms.map(
    (form: ISheetForm, piece: number): ILaidSheetPiece => ({
      form,
      triangles: new Uint32Array(counts[piece]!),
    }),
  );
  counts.fill(0);
  for (const { piece, corners } of turned) {
    pieces[piece]!.triangles.set(corners, counts[piece]!);
    counts[piece]! += 3;
  }
  return { points, pieces };

  /** Index of an existing welded corner within `near`, or a new corner index. */
  function meet(place: IAutoMovieVector3): number {
    let known = corners.length;
    firsts.visit(place, place, (index) => {
      if (index < known && AutoMovieGeometryVector3.distance(corners[index]![0]!, place) <= near)
        known = index;
    });
    if (known === corners.length) {
      firsts.add(place, known);
      return corners.push([place]) - 1;
    }
    corners[known]!.push(place);
    return known;
  }

  /** Insert corners from other pieces that lie within `near` of an outline edge. */
  function divide(outline: readonly number[]): readonly number[] {
    const own = new Set(outline);
    return outline.flatMap(
      (from: number, index: number): readonly number[] => {
        const start: IAutoMovieVector3 = points[from]!;
        const side: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
          points[outline[(index + 1) % outline.length]!]!,
          start,
        );
        const square: number = AutoMovieGeometryVector3.dot(side, side);
        if (!(square > 0)) return [from];
        const between: [share: number, point: number][] = [];
        // Use the rounded endpoint of the same interpolation as the
        // distance predicate. Each component is monotone on [0, 1].
        const end = AutoMovieGeometryVector3.addScaled(start, side, 1);
        welded.visit(start, end, (point) => {
          if (own.has(point)) return;
          const place = points[point]!;
          const share = AutoMovieGeometryVector3.dot(
            AutoMovieGeometryVector3.subtract(place, start), side,
          ) / square;
          if (share > 0 && share < 1 &&
            AutoMovieGeometryVector3.distance(
              place, AutoMovieGeometryVector3.addScaled(start, side, share),
            ) <= near) between.push([share, point]);
        });
        between.sort(([a, i], [b, j]) => a - b || i - j);
        return [from, ...between.map(([, point]) => point)];
      },
    );
  }

  function fan(
    outline: readonly number[],
    piece: number,
  ): readonly ITriangle[] {
    if (outline.length < 3) return [];
    if (outline.length === 3)
      return [{ piece, corners: [outline[0]!, outline[1]!, outline[2]!] }];
    const middle: number =
      points.push(
        AutoMovieGeometryVector3.mean(
          outline.map((point: number): IAutoMovieVector3 => points[point]!),
        ),
      ) - 1;
    welded.add(points[middle]!, middle);
    return outline.map(
      (point: number, index: number): ITriangle => ({
        piece,
        corners: [middle, point, outline[(index + 1) % outline.length]!],
      }),
    );
  }

  function lengthOf(a: number, b: number): number {
    return AutoMovieGeometryVector3.distance(points[a]!, points[b]!);
  }

  function isLong({ corners: [a, b, c] }: ITriangle): boolean {
    return Math.max(lengthOf(a, b), lengthOf(b, c), lengthOf(c, a)) > cell;
  }

  /** Bisect every edge longer than `cell` across active parent triangles only. */
  function halveActive(parents: readonly ITriangleNode[]): ITriangleNode[] {
    const middles: Map<string, number> = new Map();
    const middleOf = (a: number, b: number): number | null => {
      if (lengthOf(a, b) <= cell) return null;
      const key: string = keyOf(a, b);
      const known: number | undefined = middles.get(key);
      if (known !== undefined) return known;
      const made: number =
        points.push(
          AutoMovieGeometryVector3.mean([points[a]!, points[b]!]),
        ) - 1;
      middles.set(key, made);
      return made;
    };
    const nextActive: ITriangleNode[] = [];
    for (const parent of parents) {
      const {
        piece,
        corners: [a, b, c],
      } = parent;
      const middle: readonly (number | null)[] = [
        middleOf(a, b),
        middleOf(b, c),
        middleOf(c, a),
      ];
      const cut: number = middle.filter(
        (one: number | null): boolean => one !== null,
      ).length;
      if (cut === 0) continue;
      const parts = (): readonly ITriangle["corners"][] => {
        const [ab, bc, ca] = middle;
        if (cut === 3)
          return [
            [a, ab!, ca!],
            [ab!, b, bc!],
            [ca!, bc!, c],
            [ab!, bc!, ca!],
          ];
        const first: number =
          cut === 1
            ? middle.findIndex(
                (one: number | null): boolean => one !== null,
              )
            : (middle.indexOf(null) + 1) % 3;
        const ring: ITriangle["corners"] = [a, b, c];
        const [p, q, r]: readonly [number, number, number] = [
          ring[first]!,
          ring[(first + 1) % 3]!,
          ring[(first + 2) % 3]!,
        ];
        const pq: number = middle[first]!;
        if (cut === 1)
          return [
            [p, pq, r],
            [pq, q, r],
          ];
        const qr: number = middle[(first + 1) % 3]!;
        return lengthOf(p, qr) <= lengthOf(pq, r)
          ? [
              [pq, q, qr],
              [p, pq, qr],
              [p, qr, r],
            ]
          : [
              [pq, q, qr],
              [p, pq, r],
              [pq, qr, r],
            ];
      };
      const children: ITriangleNode[] = parts().map(
        (own: ITriangle["corners"]): ITriangleNode => ({
          piece,
          corners: own,
          children: null,
        }),
      );
      parent.children = children;
      for (const child of children) {
        if (isLong(child)) nextActive.push(child);
      }
    }
    return nextActive;
  }

  /** Flatten leaf triangles in exact original pre-order flatMap sequence. */
  function flattenNodes(
    nodes: readonly ITriangleNode[],
    out: ITriangle[],
  ): void {
    const stack: ITriangleNode[] = [];
    for (let i: number = nodes.length - 1; i >= 0; --i) stack.push(nodes[i]!);
    while (stack.length > 0) {
      const node: ITriangleNode = stack.pop()!;
      if (node.children === null) {
        out.push({ piece: node.piece, corners: node.corners });
      } else {
        for (let i: number = node.children.length - 1; i >= 0; --i)
          stack.push(node.children[i]!);
      }
    }
  }
}

/** Orient all triangles consistently with the first, or `null` when disconnected or non-manifold. */
function turn(triangles: readonly ITriangle[]): readonly ITriangle[] | null {
  const sides: Map<string, number[]> = new Map();
  for (const [index, { corners }] of triangles.entries())
    for (const key of keysOf(corners)) {
      const own: number[] = sides.get(key) ?? [];
      own.push(index);
      if (own.length > 2) return null;
      sides.set(key, own);
    }
  const turned: Map<number, ITriangle> = new Map(
    triangles.slice(0, 1).map((one: ITriangle): [number, ITriangle] => [0, one]),
  );
  for (const [index, { corners }] of turned)
    for (const [side, key] of keysOf(corners).entries()) {
      const next: number | undefined = sides
        .get(key)!
        .find((one: number): boolean => one !== index);
      if (next === undefined || turned.has(next)) continue;
      const {
        piece,
        corners: [a, b, c],
      }: ITriangle = triangles[next]!;
      const from: number = corners[side]!;
      const to: number = corners[(side + 1) % 3]!;
      const against: boolean = [
        [a, b],
        [b, c],
        [c, a],
      ].some(([p, q]): boolean => p === from && q === to);
      turned.set(next, { piece, corners: against ? [a, c, b] : [a, b, c] });
    }
  return turned.size === 0 || turned.size < triangles.length
    ? null
    : [...turned.values()];
}

function keysOf([a, b, c]: ITriangle["corners"]): readonly string[] {
  return [keyOf(a, b), keyOf(b, c), keyOf(c, a)];
}

function keyOf(a: number, b: number): string {
  return `${Math.min(a, b)},${Math.max(a, b)}`;
}

interface ITriangle {
  readonly piece: number;
  readonly corners: readonly [number, number, number];
}

interface ITriangleNode {
  readonly piece: number;
  readonly corners: readonly [number, number, number];
  children: readonly ITriangleNode[] | null;
}
