import type {
  IAutoMovieGarmentTopology,
  IAutoMovieVector2,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import type { ILaidPieces } from "./ILaidPieces";

/**
 * Lay the flat pieces of a sewn topology onto one another in the horizontal plane.
 *
 * The first piece lies with its outer side up (`+Y`). Each subsequent piece is chosen by
 * largest shared seam count with an already-laid piece and folded over that seam via a
 * planar Procrustes fit, mirrored so inner faces meet. Overlay pieces sewn onto a face keep
 * the host orientation and offset to the requested side. Disconnected pieces are placed
 * side by side along `+X`.
 *
 * @param topology Flat coordinates, panel ownership, shared particle ids, and optional overlays.
 * @param apart Vertical separation between stacked pieces, metres.
 */
export function layPieces(
  {
    flat,
    overlays = [],
    panels,
    particles,
  }: Pick<
    IAutoMovieGarmentTopology,
    "flat" | "overlays" | "panels" | "particles"
  >,
  apart: number,
): ILaidPieces {
  const rows: Map<string, number[]> = new Map();
  for (const [row, panel] of panels.entries()) push(rows, panel, row);
  const joins: readonly IJoin[] = listJoins();
  const incident: Map<string, number[]> = new Map();
  for (let i: number = 0; i < joins.length; ++i) {
    const [one, other] = joins[i]!.pieces;
    push(incident, one, i);
    push(incident, other, i);
  }
  const enqueued: Uint8Array = new Uint8Array(joins.length);
  const frontier: number[] = [];
  const higher = (a: number, b: number): boolean => {
    const la: number = joins[a]!.pairs.length;
    const lb: number = joins[b]!.pairs.length;
    return la > lb || (la === lb && a < b);
  };
  const pushHeap = (idx: number): void => {
    let pos: number = frontier.length;
    frontier.push(idx);
    while (pos > 0) {
      const parent: number = (pos - 1) >>> 1;
      const pIdx: number = frontier[parent]!;
      if (!higher(idx, pIdx)) break;
      frontier[pos] = pIdx;
      pos = parent;
    }
    frontier[pos] = idx;
  };
  const popHeap = (): number => {
    const top: number = frontier[0]!;
    const last: number = frontier.pop()!;
    if (frontier.length > 0) {
      let pos: number = 0;
      const len: number = frontier.length;
      for (;;) {
        const left: number = 2 * pos + 1;
        if (left >= len) break;
        const right: number = left + 1;
        let best: number = left;
        if (right < len && higher(frontier[right]!, frontier[left]!)) best = right;
        const bIdx: number = frontier[best]!;
        if (!higher(bIdx, last)) break;
        frontier[pos] = bIdx;
        pos = best;
      }
      frontier[pos] = last;
    }
    return top;
  };
  const laid: Map<string, ILaid> = new Map();
  const stacks: [number, number] = [0, 0];
  let end: number = 0;
  for (const root of rows.keys()) {
    if (laid.has(root)) continue;
    const own: readonly IAutoMovieVector2[] = rows
      .get(root)!
      .map((row: number): IAutoMovieVector2 => flat[row]!);
    const start: number =
      laid.size === 0
        ? 0
        : end + apart - Math.min(...own.map((
          { x }: IAutoMovieVector2,
        ): number => x));
    lay(root, { turned: false, cos: 1, sin: 0, x: start, y: 0 }, 0);
    for (let next: IStep | null = nextStep(); next !== null; next = nextStep()) {
      const { from, join, piece } = next;
      const base: ILaid = laid.get(from)!;
      const turned: boolean = join.face === null ? !base.turned : base.turned;
      const pairs: readonly (readonly [IAutoMovieVector2, IAutoMovieVector2])[] =
        join.pairs.map(
          ([a, b]): readonly [IAutoMovieVector2, IAutoMovieVector2] =>
            panels[a] === piece ? [flat[a]!, placed(b)] : [flat[b]!, placed(a)],
        );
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

  function lay(piece: string, place: IPlace, level: number): void {
    laid.set(piece, { ...place, level });
    for (const row of rows.get(piece)!) end = Math.max(end, placed(row).x);
    const list: number[] | undefined = incident.get(piece);
    if (list !== undefined) {
      for (let i: number = 0; i < list.length; ++i) {
        const idx: number = list[i]!;
        if (enqueued[idx] !== 0) continue;
        const [one, other] = joins[idx]!.pieces;
        if (laid.has(one) !== laid.has(other)) {
          enqueued[idx] = 1;
          pushHeap(idx);
        }
      }
    }
  }

  function faceLevel(
    base: ILaid,
    { face, above }: IJoin,
    piece: string,
  ): number {
    if (face === null) {
      const side: 0 | 1 = base.turned ? 0 : 1;
      return apart * (side === 0 ? ++stacks[0] : -++stacks[1]);
    }
    const out: number = (face === "outer") === (above === piece) ? 1 : -1;
    return base.level + ((base.turned ? -out : out) * apart) / 2;
  }

  function nextStep(): IStep | null {
    while (frontier.length > 0) {
      const idx: number = popHeap();
      const join: IJoin = joins[idx]!;
      const [one, other] = join.pieces;
      if (laid.has(one) === laid.has(other)) continue;
      return laid.has(one)
        ? { from: one, piece: other, join }
        : { from: other, piece: one, join };
    }
    return null;
  }

  function listJoins(): readonly IJoin[] {
    const found: Map<string, IJoin & { readonly pairs: [number, number][] }> =
      new Map();
    const add = (a: number, b: number, face: IJoin["face"]): void => {
      const one: string = panels[a]!;
      const other: string = panels[b]!;
      if (one === other) return;
      const pieces: readonly [string, string] =
        face === null && other < one ? [other, one] : [one, other];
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

  function placed(row: number): IAutoMovieVector2 {
    const { cos, sin, turned, x, y } = laid.get(panels[row]!)!;
    const point: IAutoMovieVector2 = flat[row]!;
    const across: number = turned ? -point.x : point.x;
    return {
      x: x + cos * across - sin * point.y,
      y: y + sin * across + cos * point.y,
    };
  }

  function widest(): ILaidPieces["gap"] {
    const first: Map<number, number> = new Map();
    let gap: ILaidPieces["gap"] = { distance: 0, piece: null };
    for (const [row, particle] of particles.entries()) {
      const other: number | undefined = first.get(particle);
      if (other === undefined) {
        first.set(particle, row);
        continue;
      }
      const a: IAutoMovieVector2 = placed(row);
      const b: IAutoMovieVector2 = placed(other);
      const distance: number = hypotBinary64(a.x - b.x, a.y - b.y);
      if (distance > gap.distance) gap = { distance, piece: panels[row]! };
    }
    return gap;
  }
}

/** Planar rigid Procrustes fit minimizing squared distance across point pairs. */
function fit(
  pairs: readonly (readonly [IAutoMovieVector2, IAutoMovieVector2])[],
  turned: boolean,
): IPlace {
  const own: readonly IAutoMovieVector2[] = pairs.map(
    ([{ x, y }]): IAutoMovieVector2 => ({ x: turned ? -x : x, y }),
  );
  const from: IAutoMovieVector2 = middle(own);
  const to: IAutoMovieVector2 = middle(
    pairs.map(([, target]): IAutoMovieVector2 => target),
  );
  let along: number = 0;
  let aside: number = 0;
  for (const [index, [, target]] of pairs.entries()) {
    const ax: number = own[index]!.x - from.x;
    const ay: number = own[index]!.y - from.y;
    const bx: number = target.x - to.x;
    const by: number = target.y - to.y;
    along += ax * bx + ay * by;
    aside += ax * by - ay * bx;
  }
  const length: number = hypotBinary64(along, aside);
  const cos: number = length === 0 ? 1 : along / length;
  const sin: number = length === 0 ? 0 : aside / length;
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
    x:
      points.reduce(
        (sum: number, { x }: IAutoMovieVector2): number => sum + x,
        0,
      ) / points.length,
    y:
      points.reduce(
        (sum: number, { y }: IAutoMovieVector2): number => sum + y,
        0,
      ) / points.length,
  };
}

function push<Key>(rows: Map<Key, number[]>, key: Key, row: number): void {
  const own: number[] | undefined = rows.get(key);
  if (own) own.push(row);
  else rows.set(key, [row]);
}

interface IPlace {
  readonly turned: boolean;
  readonly cos: number;
  readonly sin: number;
  readonly x: number;
  readonly y: number;
}

interface ILaid extends IPlace {
  readonly level: number;
}

interface IJoin {
  readonly pieces: readonly [string, string];
  readonly pairs: readonly (readonly [number, number])[];
  readonly face: "outer" | "inner" | null;
  readonly above: string;
}

interface IStep {
  readonly from: string;
  readonly piece: string;
  readonly join: IJoin;
}
