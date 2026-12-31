import type { IAutoMovieVector3 } from "@automovie/interface";

import { addScaled, distance } from "../vectors/vector3";
import type { ISheetForm } from "./ISheetForm";
import type { ISheetNet } from "./ISheetNet";
import type { ISheetSnap } from "./ISheetSnap";
import { flatOf } from "./flatOf";
import { isSheetRim } from "./isSheetRim";
import { listRimNeighbours } from "./listRimNeighbours";
import { listSheetNeighbours } from "./listSheetNeighbours";
import { moveSheetPoint } from "./moveSheetPoint";

/**
 * Give the mesh of a piece a point at a place, and answer its index, or `null` when the place lies
 * beside the piece.
 *
 * A point that is there already serves. Otherwise the nearest one moves there when the triangles
 * around it allow it. Otherwise an edge or a triangle is divided, whichever leaves the higher least
 * triangle, so a place close to an edge gives no sliver.
 *
 * @param place Place in the plane of the piece, as `flatOf` gives it.
 * @param fixed Points that may not move. An edge between two of them is divided on it alone.
 */
export function insertSheetPoint(
  net: ISheetNet,
  piece: number,
  form: ISheetForm,
  place: IAutoMovieVector3,
  fixed: ReadonlySet<number>,
  { inner, rim, longest, rounding }: ISheetSnap,
): number | null {
  const { points, cells }: ISheetNet = net;
  const flat = (point: number): IAutoMovieVector3 => flatOf(form, points[point]!);
  const home: IHome | null = findHome();
  if (home === null || Math.min(...home.heights) < -rim) return null;
  const { cell, turn, heights }: IHome = home;
  const { corners }: ISheetNet.ICell = cells[cell]!;
  /** The edge across from each corner, in the winding of the triangle. */
  const across = (corner: number): readonly [number, number] => [
    corners[(corner + 1) % 3]!,
    corners[(corner + 2) % 3]!,
  ];
  /** Whether an edge may lie on an earlier line, which must stay straight. */
  const isKept = (a: number, b: number): boolean => fixed.has(a) && fixed.has(b);
  const shares: readonly number[] = home.shares.map(
    (share: number, corner: number): number => {
      const [a, b] = across(corner);
      return share <= 0 ||
        (heights[corner]! <= inner && isKept(a, b)) ||
        (heights[corner]! <= rim && isSheetRim(net, a, b))
        ? 0
        : share;
    },
  );
  const whole: number = shares.reduce((sum: number, one: number): number => sum + one, 0);
  const target: IAutoMovieVector3 = shares.reduce(
    (sum: IAutoMovieVector3, share: number, corner: number): IAutoMovieVector3 =>
      addScaled(sum, points[corners[corner]!]!, share / whole),
    { x: 0, y: 0, z: 0 },
  );
  const far = (point: number): number => distance(points[point]!, target);
  const near: readonly number[] = [
    ...new Set(
      corners.flatMap((corner: number): readonly number[] => [
        corner,
        ...listSheetNeighbours(net, corner, piece),
      ]),
    ),
  ].sort((a: number, b: number): number => far(a) - far(b));
  const known: number | undefined = near.find(
    (point: number): boolean =>
      far(point) <= (listRimNeighbours(net, point).length > 0 ? rim : inner),
  );
  if (known !== undefined) return known;
  const moved: number | undefined = near.find(
    (point: number): boolean =>
      corners.includes(point) &&
      !fixed.has(point) &&
      moveSheetPoint(net, point, target, longest, rounding),
  );
  if (moved !== undefined) return moved;

  const edge: number = shares.indexOf(0);
  if (edge !== -1) return net.splitEdge(...across(edge), target);
  const middle: IAutoMovieVector3 = flatOf(form, target);
  let best: number = leastHeight(
    [0, 1, 2].map((corner: number): ITriple => {
      const [a, b] = across(corner);
      return [flat(a), flat(b), middle];
    }),
  );
  let split: readonly [number, number] | null = null;
  for (const corner of [0, 1, 2]) {
    const [a, b] = across(corner);
    if (isKept(a, b) || isSheetRim(net, a, b)) continue;
    const c: number = corners[corner]!;
    const beyond: number = net.on(a, b).find((one: number): boolean => one !== cell)!;
    const d: number = cells[beyond]!.corners.find(
      (one: number): boolean => one !== a && one !== b,
    )!;
    if (far(d) > Math.max(longest, distance(points[a]!, points[d]!), distance(points[b]!, points[d]!)))
      continue;
    const least: number = leastHeight([
      [flat(a), middle, flat(c)],
      [middle, flat(b), flat(c)],
      [flat(b), middle, flat(d)],
      [middle, flat(a), flat(d)],
    ]);
    if (least <= best) continue;
    best = least;
    split = [a, b];
  }
  return split === null
    ? net.splitCell(cell, target)
    : net.splitEdge(...split, target);

  /** Triangle in which the place lies deepest, or that it leaves least. */
  function findHome(): IHome | null {
    let found: IHome | null = null;
    for (const [index, own] of cells.entries()) {
      if (own.piece !== piece) continue;
      const ring: readonly IAutoMovieVector3[] = own.corners.map(flat);
      const area: number = areaOf([ring[0]!, ring[1]!, ring[2]!]);
      const parts: readonly number[] = ring.map(
        (_: IAutoMovieVector3, corner: number): number =>
          areaOf([ring[(corner + 1) % 3]!, ring[(corner + 2) % 3]!, place]) / area,
      );
      const rises: readonly number[] = parts.map(
        (part: number, corner: number): number =>
          (part * Math.abs(area)) /
          distance(ring[(corner + 1) % 3]!, ring[(corner + 2) % 3]!),
      );
      if (
        found === null ||
        Math.min(...rises) > Math.min(...found.heights)
      )
        found = {
          cell: index,
          turn: Math.sign(area),
          shares: parts,
          heights: rises,
        };
    }
    return found;
  }

  /** Least height of some triangles over their longest sides, below zero when one is turned over. */
  function leastHeight(triples: readonly ITriple[]): number {
    return Math.min(
      ...triples.map(
        ([a, b, c]: ITriple): number =>
          (turn * areaOf([a, b, c])) /
          Math.max(distance(a, b), distance(b, c), distance(c, a)),
      ),
    );
  }
}

type ITriple = readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];

interface IHome {
  readonly cell: number;
  readonly turn: number;
  readonly shares: readonly number[];
  readonly heights: readonly number[];
}

/** Twice the area of a triangle in the plane, with the sign of its winding. */
function areaOf([a, b, c]: ITriple): number {
  return (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
}
