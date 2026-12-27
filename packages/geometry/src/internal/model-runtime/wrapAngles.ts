import type { IAutoMovieModelBend } from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { writeSineCosine } from "../binary64/binary64Operations/writeSineCosine";

/**
 * Turning angle in degrees for each hinge of a part that wraps round a closed oval contour.
 *
 * The contour starts tangent to the resting course at the held end with diameter `along`
 * parallel to that course and `across` perpendicular to both the course and the bend axis.
 * Round `r` (counted from 0) lies `(r + 0.5) * thickness` outside the inner oval by
 * Steiner's parallel-curve formula, so each piece's offset arc length is
 * `length + (r + 0.5) * thickness * turn`. The four quarters of the oval mirror one another, so one of
 * them is measured.
 */
export function wrapAngles(
  wrap: IAutoMovieModelBend.IWrap,
  links: readonly { readonly start: number; readonly bends: number }[],
  length: number,
  held: number,
): readonly number[] {
  const { along, across, thickness = 0 } = wrap;
  if (
    along <= 0 || along === Infinity ||
    across <= 0 || across === Infinity ||
    thickness < 0 || thickness === Infinity
  )
    throw new RangeError("Invalid wrap contour dimensions");
  const angles: number[] = links.map(() => 0);
  if (links.length < 2) return angles;
  if (length <= 0 || length === Infinity)
    throw new RangeError("Unrepresentable hinge travel");

  const semiAlong: number = 0.5 * along;
  const semiAcross: number = 0.5 * across;
  const dPhi: number = TWO_PI / PIECES;

  // The first quarter: how fast the contour runs at each half step, and its heading at each step.
  const speeds: Float64Array = new Float64Array(HALF_STEPS + 1);
  for (let j: number = 0; j <= HALF_STEPS; ++j)
    speeds[j] = hypotBinary64(
      semiAlong * QUARTER_SINES[HALF_STEPS - j]!,
      semiAcross * QUARTER_SINES[j]!,
    );
  const headings: Float64Array = new Float64Array(QUARTER_PIECES + 1);
  const sines: Float64Array = new Float64Array(QUARTER_PIECES + 1);
  const cosines: Float64Array = new Float64Array(QUARTER_PIECES + 1);
  cosines[0] = 1;
  for (let k: number = 1; k < QUARTER_PIECES; ++k) {
    const x: number = semiAlong * QUARTER_SINES[HALF_STEPS - 2 * k]!;
    const y: number = semiAcross * QUARTER_SINES[2 * k]!;
    headings[k] = Math.max(headings[k - 1]!, atan2Binary64(y, x));
    sines[k] = y / speeds[2 * k]!;
    cosines[k] = x / speeds[2 * k]!;
  }
  headings[QUARTER_PIECES] = HALF_PI;
  sines[QUARTER_PIECES] = 1;

  const pieces: IPiece[] = new Array<IPiece>(PIECES);
  let basePerimeter: number = 0;
  let startX: number = 0;
  let startY: number = 0;
  let prevHeading: number = 0;
  let prevSin: number = 0;
  let prevCos: number = 1;
  for (let i: number = 0; i < PIECES; ++i) {
    // Every other quarter runs through the first one backward.
    const inside: number = i % QUARTER_PIECES;
    const like: number = Math.floor(i / QUARTER_PIECES) % 2 === 0
      ? inside
      : QUARTER_PIECES - 1 - inside;
    const pieceLength: number = (dPhi / 6) *
      (speeds[2 * like]! + 4 * speeds[2 * like + 1]! + speeds[2 * like + 2]!);
    const quarters: number = Math.floor((i + 1) / QUARTER_PIECES);
    const beyond: number = (i + 1) % QUARTER_PIECES;
    const back: boolean = quarters % 2 === 1;
    const step: number = back ? QUARTER_PIECES - beyond : beyond;
    const nextHeading: number = Math.max(
      prevHeading,
      back
        ? (quarters + 1) * HALF_PI - headings[step]!
        : quarters * HALF_PI + headings[step]!,
    );
    const turn: number = nextHeading - prevHeading;
    const nextSin: number = quarters === 2 || quarters === 3
      ? -sines[step]!
      : sines[step]!;
    const nextCos: number = quarters === 1 || quarters === 2
      ? -cosines[step]!
      : cosines[step]!;
    pieces[i] = {
      length: pieceLength,
      way: basePerimeter,
      x: startX,
      y: startY,
      h0: prevHeading,
      turn,
      sin0: prevSin,
      cos0: prevCos,
    };
    startX +=
      turn > 0 ? (pieceLength / turn) * (nextSin - prevSin) : pieceLength * prevCos;
    startY +=
      turn > 0 ? (pieceLength / turn) * (prevCos - nextCos) : pieceLength * prevSin;
    basePerimeter += pieceLength;
    prevHeading = nextHeading;
    prevSin = nextSin;
    prevCos = nextCos;
  }
  if (basePerimeter <= 0 || basePerimeter === Infinity)
    throw new RangeError("Unrepresentable hinge travel");

  /** Total arc length of the first `rounds` complete wraps (`0 .. rounds - 1`). */
  const roundsLength = (rounds: number): number =>
    rounds * basePerimeter + rounds * rounds * Math.PI * thickness;

  const halfBase: number = 0.5 * basePerimeter;
  const swell: number = Math.sqrt(Math.PI) * Math.sqrt(thickness);
  const ending: Float64Array = new Float64Array(2);

  /** The piece on which `way` metres from the held end lie, above 0, and how far along it. */
  const placeAt = (way: number): IContourPlace => {
    if (way === Infinity) throw new RangeError("Unrepresentable hinge travel");
    const estimate: number =
      thickness === 0
        ? Math.floor(way / basePerimeter)
        : Math.floor(
            way / (halfBase + hypotBinary64(halfBase, swell * Math.sqrt(way))),
          );
    if (
      !Number.isSafeInteger(estimate) ||
      estimate < 0 ||
      estimate > MAX_REPRESENTABLE_ROUNDS
    )
      throw new RangeError("Unrepresentable hinge travel");
    let rounds: number = estimate;
    let len: number = roundsLength(rounds);
    // Accumulated hinge travel can overflow.
    if (len === Infinity) throw new RangeError("Unrepresentable hinge travel");
    let adjustments: number = 0;
    while (rounds > 0 && len > way) {
      const prev: number = rounds - 1;
      const prevLen: number = roundsLength(prev);
      if (
        prev >= rounds ||
        prevLen >= len ||
        ++adjustments > MAX_ROUND_ADJUSTMENTS
      )
        throw new RangeError("Unrepresentable hinge travel");
      rounds = prev;
      len = prevLen;
    }
    adjustments = 0;
    while (true) {
      const next: number = rounds + 1;
      if (!Number.isSafeInteger(next) || next <= rounds)
        throw new RangeError("Unrepresentable hinge travel");
      const nextLen: number = roundsLength(next);
      if (nextLen > way) break;
      if (
        next > MAX_REPRESENTABLE_ROUNDS ||
        nextLen === Infinity ||
        nextLen <= len ||
        ++adjustments > MAX_ROUND_ADJUSTMENTS
      )
        throw new RangeError("Unrepresentable hinge travel");
      rounds = next;
      len = nextLen;
    }
    const remaining: number = way - len;
    const offset: number = (rounds + 0.5) * thickness;
    const turned: number = rounds * TWO_PI;
    if (
      remaining < 0 || remaining === Infinity ||
      offset < 0 || offset === Infinity ||
      turned < 0 || turned === Infinity
    )
      throw new RangeError("Unrepresentable hinge travel");
    // The last piece that begins at or before the place. Outside, each beginning lies further by the offset times its heading.
    let [first, last]: [number, number] = [0, PIECES - 1];
    while (first < last) {
      const middle: number = Math.ceil((first + last) / 2);
      if (pieces[middle]!.way + offset * pieces[middle]!.h0 <= remaining)
        first = middle;
      else last = middle - 1;
    }
    const piece: IPiece = pieces[first]!;
    const whole: number = piece.length + offset * piece.turn;
    const rest: number = Math.min(
      whole,
      remaining - piece.way - offset * piece.h0,
    );
    const partial: number = whole > 0 ? (rest / whole) * piece.turn : 0;
    const turn: number = turned + piece.h0 + partial;
    // Accumulated turning can overflow.
    if (Math.abs(turn) === Infinity)
      throw new RangeError("Unrepresentable hinge travel");
    return { piece, offset, whole, rest, partial, turn };
  };

  /** Cumulative tangent heading in radians after wrapping `way` metres from the held end. */
  const turnAt = (way: number): number => way <= 0 ? 0 : placeAt(way).turn;

  /** 2D contour station and cumulative tangent heading at the same place. */
  const contourAt = (way: number): IContourPoint => {
    if (way <= 0) return { x: 0, y: 0, turn: 0 };
    const { piece, offset, whole, rest, partial, turn }: IContourPlace =
      placeAt(way);
    let x: number = piece.x + offset * piece.sin0;
    let y: number = piece.y + offset * (1 - piece.cos0);
    if (partial > 0) {
      const radius: number = whole / piece.turn;
      writeSineCosine(piece.h0 + partial, ending, 0);
      x += radius * (ending[0]! - piece.sin0);
      y += radius * (piece.cos0 - ending[1]!);
    } else if (rest > 0) {
      x += rest * piece.cos0;
      y += rest * piece.sin0;
    }
    // The endpoint translation can overflow.
    if (Math.abs(x) === Infinity || Math.abs(y) === Infinity)
      throw new RangeError("Unrepresentable hinge travel");
    return { x, y, turn };
  };

  /**
   * Derive each moving link's heading from its two contour stations (and exact endpoint
   * tangent on the free end), then take adjacent heading differences for the hinges.
   */
  const fillBranch = (
    indices: readonly number[],
    branchLength: number,
    linkRange: (k: number) => readonly [number, number],
  ): void => {
    if (!indices.length || branchLength <= 0) return;
    const totalTurn: number = turnAt(branchLength);
    if (totalTurn <= 0 || totalTurn === Infinity)
      throw new RangeError("Unrepresentable hinge travel");
    let prev: number = 0;
    // Where one link ends the next one usually begins.
    let reached: number = 0;
    let reachedPt: IContourPoint = contourAt(reached);
    for (let k: number = 0; k < indices.length; ++k) {
      let next: number;
      if (k === indices.length - 1) {
        next = totalTurn;
      } else {
        const [lo, hi] = linkRange(k);
        const startPt: IContourPoint = lo === reached ? reachedPt : contourAt(lo);
        const endPt: IContourPoint = contourAt(hi);
        reached = hi;
        reachedPt = endPt;
        const midTurn: number = turnAt(0.5 * (lo + hi));
        const dx: number = endPt.x - startPt.x;
        const dy: number = endPt.y - startPt.y;
        if (endPt.turn - startPt.turn < Math.PI && hypotBinary64(dx, dy) > 0) {
          const raw: number = atan2Binary64(dy, dx);
          const turns: number = Math.round((midTurn - raw) / TWO_PI);
          next = raw + turns * TWO_PI;
        } else {
          next = midTurn;
        }
        next = Math.min(totalTurn, Math.max(prev, next));
      }
      const delta: number = (next - prev) * DEGREES_PER_RADIAN;
      if (delta < 0 || delta === Infinity)
        throw new RangeError("Unrepresentable hinge travel");
      angles[indices[k]!] = delta;
      prev = next;
    }
  };

  if (held === links.length - 1) {
    const indices: number[] = [];
    for (let i: number = links.length - 1; i >= 1; --i) indices.push(i);
    fillBranch(indices, length, (k) => {
      const link = links[links.length - 2 - k]!;
      return [
        Math.max(0, length - (link.start + link.bends)),
        Math.min(length, length - link.start),
      ];
    });
  } else if (held === 0) {
    const indices: number[] = [];
    for (let i: number = 1; i < links.length; ++i) indices.push(i);
    fillBranch(indices, length, (k) => {
      const link = links[k + 1]!;
      return [
        Math.max(0, link.start),
        Math.min(length, link.start + link.bends),
      ];
    });
  } else {
    const heldMid: number = links[held]!.start + 0.5 * links[held]!.bends;
    const firstSide: number[] = [];
    for (let i: number = held; i >= 1; --i) firstSide.push(i);
    fillBranch(firstSide, heldMid, (k) => {
      const link = links[held - 1 - k]!;
      return [
        Math.max(0, heldMid - (link.start + link.bends)),
        Math.min(heldMid, heldMid - link.start),
      ];
    });
    const lastLength: number = length - heldMid;
    const lastSide: number[] = [];
    for (let i: number = held + 1; i < links.length; ++i) lastSide.push(i);
    fillBranch(lastSide, lastLength, (k) => {
      const link = links[held + 1 + k]!;
      return [
        Math.max(0, link.start - heldMid),
        Math.min(lastLength, link.start + link.bends - heldMid),
      ];
    });
  }

  return angles;
}

/** One piece of the inner oval contour. */
interface IPiece {
  readonly length: number;
  /** Way along the oval, and the place, at which it begins. */
  readonly way: number;
  readonly x: number;
  readonly y: number;
  readonly h0: number;
  readonly turn: number;
  readonly sin0: number;
  readonly cos0: number;
}

/** Sampled 2D station and cumulative tangent angle along the wrapped contour. */
interface IContourPoint {
  readonly x: number;
  readonly y: number;
  readonly turn: number;
}

/** A place on the wrapped contour before its coordinates are worked out. */
interface IContourPlace {
  readonly piece: IPiece;
  /** How far outside the inner oval the round lies. */
  readonly offset: number;
  /** Length of the piece on that round, and the way along it. */
  readonly whole: number;
  readonly rest: number;
  /** Turning along that way, and from the held end, radians. */
  readonly partial: number;
  readonly turn: number;
}

const HALF_PI: number = 0.5 * Math.PI;
const TWO_PI: number = 2 * Math.PI;
const DEGREES_PER_RADIAN: number = 180 / Math.PI;

/**
 * Quadrature stations round the oval: a multiple of 4 so every piece stays within one
 * quadrant (positive turn < pi/2 for any aspect ratio) and Simpson's rule holds arc length
 * within ~1e-8.
 */
const PIECES: number = 360;
const QUARTER_PIECES: number = PIECES / 4;
const HALF_STEPS: number = 2 * QUARTER_PIECES;

/**
 * Sine at each half step of the first quarter. The cosine of a half step is the sine of the one that
 * lies as far from the other end, so half of the angles give both halves.
 */
const QUARTER_SINES: ArrayLike<number> = quarterSines();

function quarterSines(): Float64Array {
  const table: Float64Array = new Float64Array(HALF_STEPS + 1);
  const pair: Float64Array = new Float64Array(2);
  for (let j: number = 1; 2 * j < HALF_STEPS; ++j) {
    writeSineCosine((j * HALF_PI) / HALF_STEPS, pair, 0);
    table[j] = pair[0]!;
    table[HALF_STEPS - j] = pair[1]!;
  }
  table[HALF_STEPS / 2] = Math.SQRT1_2;
  table[HALF_STEPS] = 1;
  return table;
}

/** Maximum complete wraps whose total turning angle stays exact in safe-integer degrees. */
const MAX_REPRESENTABLE_ROUNDS: number = Math.floor(
  Number.MAX_SAFE_INTEGER / 360,
);

/** Bound on integer round corrections around the closed-form quadratic estimate. */
const MAX_ROUND_ADJUSTMENTS: number = 16;
