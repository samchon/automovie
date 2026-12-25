import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieGarmentTopology,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { ILaidPieces } from "./ILaidPieces";

/**
 * Lay the flat pieces of a sewn thing on each other, as a finished one lies on a table.
 *
 * The first piece lies with its outer side up. Each next one is the piece that shares the most sewn
 * points with one that lies already, and it is folded over this seam: turned over, with the
 * points of the seam on each other as well as a rigid piece can bring them. So the inner sides
 * of all pieces face the middle, and those with the same side up lie in a stack. A piece that is sewn onto
 * the face of another lies on that face and is not turned over. Pieces that nothing joins lie beside each other.
 *
 * A seam that this walk does not follow stays open, such as that of a sleeve along the arm. Its two
 * sides begin apart, and whoever moves the cloth draws them together.
 *
 * The law reads which points are sewn and nothing else, so a shirt, a bag, a sail and a tent are
 * laid alike.
 *
 * @param apart Metres between two pieces that lie on each other.
 */
export function layPieces(
  { flat, overlays = [], panels, particles }: Pick<IAutoMovieGarmentTopology, "flat" | "overlays" | "panels" | "particles">,
  apart: number,
): ILaidPieces {
  const rows: Map<string, number[]> = new Map();
  for (const [row, panel] of panels.entries()) push(rows, panel, row);
  const joins: readonly IJoin[] = listJoins();
  const laid: Map<string, ILaid> = new Map();
  /** Pieces with the outer side up, and with it down. */
  const stacks: [number, number] = [0, 0];
  /** The right end of all that lies. */
  let end: number = 0;
  for (const root of rows.keys()) {
    if (laid.has(root)) continue;
    const own: readonly IAutoMovieVector2[] = rows.get(root)!.map((row) => flat[row]!);
    const start: number = laid.size === 0 ? 0 : end + apart - Math.min(...own.map(({ x }) => x));
    lay(root, { turned: false, cos: 1, sin: 0, x: start, y: 0 }, 0);
    for (let next: IStep | null = nextStep(); next !== null; next = nextStep()) {
      const { from, join, piece } = next;
      const base: ILaid = laid.get(from)!;
      const turned: boolean = join.face === null ? !base.turned : base.turned;
      const pairs = join.pairs.map(([a, b]): readonly [IAutoMovieVector2, IAutoMovieVector2] =>
        panels[a] === piece ? [flat[a]!, placed(b)] : [flat[b]!, placed(a)]);
      lay(piece, fit(pairs, turned), faceLevel(base, join, piece));
    }
  }
  const positions: Float64Array = new Float64Array(3 * flat.length);
  for (const row of flat.keys()) {
    const { x, y } = placed(row);
    positions[3 * row] = x;
    positions[3 * row + 1] = laid.get(panels[row]!)!.level;
    positions[3 * row + 2] = -y;
  }
  return { positions, gap: widest() };

  /** Put a piece down. */
  function lay(piece: string, place: IPlace, level: number): void {
    laid.set(piece, { ...place, level });
    for (const row of rows.get(piece)!) end = Math.max(end, placed(row).x);
  }

  /** The height of a piece: next in the stack of its side, or on the face onto which it is sewn. */
  function faceLevel(base: ILaid, { face, above }: IJoin, piece: string): number {
    if (face === null) {
      const side: 0 | 1 = base.turned ? 0 : 1;
      return apart * (side === 0 ? ++stacks[0] : -++stacks[1]);
    }
    // The side of the lying piece on which this one goes. A piece that is turned over has its outer side down.
    const out: number = (face === "outer") === (above === piece) ? 1 : -1;
    return base.level + ((base.turned ? -out : out) * apart) / 2;
  }

  /** The piece that shares the most sewn points with one that lies. */
  function nextStep(): IStep | null {
    let best: IStep | null = null;
    for (const join of joins) {
      const [one, other] = join.pieces;
      if (laid.has(one) === laid.has(other)) continue;
      if (best !== null && join.pairs.length <= best.join.pairs.length) continue;
      best = laid.has(one)
        ? { from: one, piece: other, join }
        : { from: other, piece: one, join };
    }
    return best;
  }

  /** The points that two pieces share, for each two of them. */
  function listJoins(): readonly IJoin[] {
    const found: Map<string, IJoin & { readonly pairs: [number, number][] }> = new Map();
    const add = (a: number, b: number, face: IJoin["face"]): void => {
      const [one, other]: readonly [string, string] = [panels[a]!, panels[b]!];
      if (one === other) return;
      const pieces: readonly [string, string] = face === null && other < one ? [other, one] : [one, other];
      const key: string = JSON.stringify([...pieces, face]);
      const join = found.get(key) ?? { pieces, pairs: [], face, above: one };
      found.set(key, join);
      join.pairs.push([a, b]);
    };
    const copies: Map<number, number[]> = new Map();
    for (const [row, particle] of particles.entries()) {
      for (const other of copies.get(particle) ?? []) add(other, row, null);
      push(copies, particle, row);
    }
    for (const { above, below, side } of overlays)
      for (const [index, row] of above.entries()) add(row, below[index]!, side);
    return [...found.values()];
  }

  /** Where a row lies on the table, seen from above. */
  function placed(row: number): IAutoMovieVector2 {
    const { cos, sin, turned, x, y } = laid.get(panels[row]!)!;
    const point: IAutoMovieVector2 = flat[row]!;
    const across: number = turned ? -point.x : point.x;
    return {
      x: x + cos * across - sin * point.y,
      y: y + sin * across + cos * point.y,
    };
  }

  /** The greatest distance between two rows that show one particle, with one of its pieces. */
  function widest(): ILaidPieces["gap"] {
    const first: Map<number, number> = new Map();
    let gap: ILaidPieces["gap"] = { distance: 0, piece: null };
    for (const [row, particle] of particles.entries()) {
      const other: number | undefined = first.get(particle);
      if (other === undefined) {
        first.set(particle, row);
        continue;
      }
      const [a, b] = [placed(row), placed(other)];
      const distance: number = AutoMovieGeometryMath.hypot(a.x - b.x, a.y - b.y);
      if (distance > gap.distance) gap = { distance, piece: panels[row]! };
    }
    return gap;
  }
}

/**
 * The rigid place that brings points nearest to others, by the least sum of squares.
 *
 * @param pairs A point of the piece in its chart and where it should lie.
 */
function fit(
  pairs: readonly (readonly [IAutoMovieVector2, IAutoMovieVector2])[],
  turned: boolean,
): IPlace {
  const own: readonly IAutoMovieVector2[] = pairs.map(([{ x, y }]) => ({ x: turned ? -x : x, y }));
  const from: IAutoMovieVector2 = middle(own);
  const to: IAutoMovieVector2 = middle(pairs.map(([, target]) => target));
  let along: number = 0;
  let aside: number = 0;
  for (const [index, [, target]] of pairs.entries()) {
    const [ax, ay] = [own[index]!.x - from.x, own[index]!.y - from.y];
    const [bx, by] = [target.x - to.x, target.y - to.y];
    along += ax * bx + ay * by;
    aside += ax * by - ay * bx;
  }
  const length: number = Math.sqrt(along * along + aside * aside);
  // A single point gives no direction, so the piece keeps that of its chart.
  const [cos, sin]: readonly [number, number] = length === 0 ? [1, 0] : [along / length, aside / length];
  return {
    turned,
    cos,
    sin,
    x: to.x - cos * from.x + sin * from.y,
    y: to.y - sin * from.x - cos * from.y,
  };
}

function middle(points: readonly IAutoMovieVector2[]): IAutoMovieVector2 {
  return {
    x: points.reduce((sum, { x }) => sum + x, 0) / points.length,
    y: points.reduce((sum, { y }) => sum + y, 0) / points.length,
  };
}

function push<Key>(rows: Map<Key, number[]>, key: Key, row: number): void {
  const own: number[] | undefined = rows.get(key);
  if (own) own.push(row);
  else rows.set(key, [row]);
}

/** A rigid place in the plane. */
interface IPlace {
  /** Whether the outer side looks down. Then the chart is mirrored before it is turned. */
  readonly turned: boolean;
  readonly cos: number;
  readonly sin: number;
  readonly x: number;
  readonly y: number;
}

/** A piece that lies. */
interface ILaid extends IPlace {
  /** Metres above the first piece. */
  readonly level: number;
}

/** What joins two pieces. */
interface IJoin {
  readonly pieces: readonly [string, string];

  /** Rows of the two pieces that are sewn together. */
  readonly pairs: readonly (readonly [number, number])[];

  /** The face onto which one of them is sewn, or `null` for a seam at their edges. */
  readonly face: "outer" | "inner" | null;

  /** The piece on top, where one is sewn onto a face. */
  readonly above: string;
}

/** The next piece to lay and the one beside which it goes. */
interface IStep {
  readonly from: string;
  readonly piece: string;
  readonly join: IJoin;
}
