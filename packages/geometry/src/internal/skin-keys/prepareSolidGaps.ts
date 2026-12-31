import type {
  AutoMovieVector3Tuple,
  IAutoMovieMesh,
} from "@automovie/interface";

import { prepareSeamWeld } from "../mesh-topology/prepareSeamWeld";
import type { prepareNearestSurfaceSearch } from "../surface-tree/prepareNearestSurfaceSearch";
import { add } from "../vectors/tuple3/add";
import { cross } from "../vectors/tuple3/cross";
import { dot } from "../vectors/tuple3/dot";
import { sub } from "../vectors/tuple3/sub";
import { unit } from "../vectors/tuple3/unit";

/**
 * Prepare to measure how much the distance changes between a solid and the cloth beneath it.
 *
 * Each face of the cloth has a cell: the places straight over or under it, and beyond an edge
 * that bends away from them, those up to the middle between the two faces. So the cells leave no
 * gap along an edge. A face of the solid is cut by the cells that it crosses at rest, and every
 * piece is measured from the plane of its cloth face. That distance is linear over a piece, so
 * its greatest change lies at a corner of the piece. The corners are the vertices of the solid
 * and the places where its faces cross the edges of the cells.
 *
 * Where more than two edges meet, the middles beside them can part by a sliver. A place in it
 * differs from the piece beside it by the width of the sliver times the turn of the cloth face.
 * A place beyond the border of the cloth has nothing beneath it and is left out.
 *
 * The cells are found from the faces nearest to the vertices of the solid by going from face to
 * neighbour as long as the solid crosses them, so cloth on the far side of a body is not read.
 *
 * @param positions The solids and the cloth at rest.
 * @param faces The cloth, whose faces wind alike.
 * @param nearest The search over the same faces.
 * @returns The preparation for the triangles of one solid. It answers the greatest change in
 *   metres over the solid at settled places.
 */
export function prepareSolidGaps(
  positions: IAutoMovieMesh["positions"],
  faces: readonly number[],
  nearest: ReturnType<typeof prepareNearestSurfaceSearch>,
): (triangles: readonly number[]) => (settled: Float64Array) => number {
  // The copies of a place that a seam parts are one, so that neighbours meet across it.
  const weld: ReturnType<typeof prepareSeamWeld> = prepareSeamWeld(faces.length / 3);
  const placeOf: Map<number, number> = new Map();
  for (const vertex of faces)
    if (!placeOf.has(vertex)) placeOf.set(vertex, weld(...placeAt(positions, vertex)));
  const ways: (AutoMovieVector3Tuple | null)[] = [];
  /** The faces round each place. */
  const fans: number[][] = [];
  for (let face: number = 0; 3 * face < faces.length; ++face) {
    ways.push(wayOf(positions, cornersOf(face)));
    for (const vertex of cornersOf(face)) (fans[placeOf.get(vertex)!] ??= []).push(face);
  }
  const walls: (ICellWalls | undefined)[] = [];

  return (triangles) => {
    const pieces: Map<number, ISolidSpot[]> = new Map();
    const measured: Map<number, Set<number>> = new Map();
    const seeds: Map<number, number> = new Map();
    for (let t: number = 0; t < triangles.length; t += 3) cutTriangle(triangles.slice(t, t + 3));
    return (settled) => {
      let most: number = 0;
      for (const [face, spots] of pieces) {
        const corners: readonly number[] = cornersOf(face);
        const origin: AutoMovieVector3Tuple = placeAt(settled, corners[0]!);
        const way: AutoMovieVector3Tuple | null = wayOf(settled, corners);
        for (const { solid, shares, gap } of spots) {
          const away: [number, number, number] = [-origin[0], -origin[1], -origin[2]];
          for (let k: number = 0; k < 3; ++k)
            for (let axis: number = 0; axis < 3; ++axis)
              away[axis]! += shares[k]! * settled[3 * solid[k]! + axis]!;
          // A face that has lost its area shows no side. No plane through it changes the distance by more.
          most = Math.max(most, way
            ? Math.abs(dot(away, way) - gap)
            : Math.sqrt(dot(away, away)) + Math.abs(gap));
        }
      }
      return most;
    };

    /** Cut one face of the solid by every cell that it crosses. */
    function cutTriangle(solid: readonly number[]): void {
      const spots: readonly AutoMovieVector3Tuple[] = solid.map((vertex) => placeAt(positions, vertex));
      const starts: ReadonlySet<number> = new Set(solid.map((vertex, k) => {
        let seed: number | undefined = seeds.get(vertex);
        if (seed === undefined) seeds.set(vertex, seed = nearest(spots[k]!)!.triangle);
        return seed;
      }));
      const found: Set<number> = new Set(starts);
      const open: number[] = [...starts];
      while (open.length > 0) {
        const face: number = open.pop()!;
        const way: AutoMovieVector3Tuple | null = ways[face] ?? null;
        // A face without area has no cell, and its neighbours lie beyond it.
        if (way && !keep(face, way, solid, spots) && !starts.has(face)) continue;
        for (const vertex of cornersOf(face))
          for (const next of fans[placeOf.get(vertex)!]!)
            if (!found.has(next)) {
              found.add(next);
              open.push(next);
            }
      }
    }

    /** Keep the corners of the piece inside one cell, and answer whether there is one. */
    function keep(
      face: number,
      way: AutoMovieVector3Tuple,
      solid: readonly number[],
      spots: readonly AutoMovieVector3Tuple[],
    ): boolean {
      const corners: readonly AutoMovieVector3Tuple[] = cornersOf(face).map((vertex) => placeAt(positions, vertex));
      walls[face] ??= wallsOf(face, way);
      const { over, under }: ICellWalls = walls[face];
      const gaps: AutoMovieVector3Tuple = heightsOf(spots, corners[0]!, way);
      let crossed: boolean = false;
      for (const [side, own] of [[1, over], [-1, under]] as const) {
        let piece: readonly AutoMovieVector3Tuple[] =
          cutPiece(WHOLE, [side * gaps[0], side * gaps[1], side * gaps[2]]);
        for (let k: number = 0; k < 3 && piece.length > 0; ++k)
          piece = cutPiece(piece, heightsOf(spots, corners[k]!, own[k]!));
        if (piece.length === 0) continue;
        crossed = true;
        let list: ISolidSpot[] | undefined = pieces.get(face);
        if (!list) {
          pieces.set(face, list = []);
          measured.set(face, new Set());
        }
        const known: Set<number> = measured.get(face)!;
        for (const shares of piece) {
          // Faces of the solid share their vertices.
          const whole: number = shares.indexOf(1);
          if (whole >= 0) {
            if (known.has(solid[whole]!)) continue;
            known.add(solid[whole]!);
          }
          list.push({ solid, shares, gap: dot(shares, gaps) });
        }
      }
      return crossed;
    }
  };

  function cornersOf(face: number): readonly number[] {
    return faces.slice(3 * face, 3 * face + 3);
  }

  /** The walls of a cell through the three sides of its face, by their ways inwards. */
  function wallsOf(face: number, way: AutoMovieVector3Tuple): ICellWalls {
    const corners: readonly number[] = cornersOf(face);
    const over: AutoMovieVector3Tuple[] = [];
    const under: AutoMovieVector3Tuple[] = [];
    for (let k: number = 0; k < 3; ++k) {
      const from: number = corners[k]!;
      const to: number = corners[(k + 1) % 3]!;
      const side: AutoMovieVector3Tuple = sub(placeAt(positions, to), placeAt(positions, from));
      const across: readonly number[] = fans[placeOf.get(to)!]!;
      const beside: readonly AutoMovieVector3Tuple[] = fans[placeOf.get(from)!]!.flatMap((other) =>
        other !== face && across.includes(other) && ways[other] ? [ways[other]] : []);
      const middle: AutoMovieVector3Tuple = beside.reduce(add, way);
      const straight: AutoMovieVector3Tuple = cross(way, side);
      // Faces that lie on each other cancel up to the rounding of their unit normals.
      const rounding: number = 8 * Number.EPSILON * (beside.length + 1);
      const leaning: AutoMovieVector3Tuple =
        dot(middle, middle) > rounding * rounding ? cross(middle, side) : straight;
      const bendsAway: boolean = dot(middle, straight) < 0;
      over.push(bendsAway ? leaning : straight);
      under.push(bendsAway ? straight : leaning);
    }
    return { over, under };
  }
}

/** The walls of the cell of a face, for the places over it and for those under it. */
interface ICellWalls {
  readonly over: readonly AutoMovieVector3Tuple[];
  readonly under: readonly AutoMovieVector3Tuple[];
}

/** A place on a face of the solid. */
interface ISolidSpot {
  /** The vertices of the face. */
  readonly solid: readonly number[];

  /** The share of each vertex in the place. */
  readonly shares: AutoMovieVector3Tuple;

  /** The height of the place over the plane of the cloth face at rest, metres. */
  readonly gap: number;
}

/** The corners of a triangle by their shares. */
const WHOLE: readonly AutoMovieVector3Tuple[] = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];

/** Cut a piece of a triangle to where a linear function, given at the three corners, is not below zero. */
function cutPiece(
  piece: readonly AutoMovieVector3Tuple[],
  values: AutoMovieVector3Tuple,
): readonly AutoMovieVector3Tuple[] {
  const kept: AutoMovieVector3Tuple[] = [];
  for (const [index, from] of piece.entries()) {
    const to: AutoMovieVector3Tuple = piece[(index + 1) % piece.length]!;
    const here: number = dot(from, values);
    const there: number = dot(to, values);
    if (here >= 0) kept.push(from);
    if ((here > 0 && there < 0) || (here < 0 && there > 0)) {
      const share: number = here / (here - there);
      kept.push([
        from[0] + share * (to[0] - from[0]),
        from[1] + share * (to[1] - from[1]),
        from[2] + share * (to[2] - from[2]),
      ]);
    }
  }
  return kept;
}

/** How far each spot lies from a place along a way. */
function heightsOf(
  spots: readonly AutoMovieVector3Tuple[],
  from: AutoMovieVector3Tuple,
  way: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return [
    dot(sub(spots[0]!, from), way),
    dot(sub(spots[1]!, from), way),
    dot(sub(spots[2]!, from), way),
  ];
}

function placeAt(positions: ArrayLike<number>, vertex: number): AutoMovieVector3Tuple {
  return [positions[3 * vertex]!, positions[3 * vertex + 1]!, positions[3 * vertex + 2]!];
}

/** The unit normal of a face, or `null` without area. */
function wayOf(
  positions: ArrayLike<number>,
  corners: readonly number[],
): AutoMovieVector3Tuple | null {
  const from: AutoMovieVector3Tuple = placeAt(positions, corners[0]!);
  return unit(cross(
    sub(placeAt(positions, corners[1]!), from),
    sub(placeAt(positions, corners[2]!), from),
  ));
}
