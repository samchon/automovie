import type { IAutoMovieModelBend } from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";

/**
 * Turning angle in degrees for each hinge of a part that wraps round a closed oval contour.
 *
 * The contour starts tangent to the resting course at the held end with diameter `along`
 * parallel to that course and `across` perpendicular to both the course and the bend axis.
 * Round `r` (counted from 0) lies `(r + 0.5) * thickness` outside the inner oval by
 * Steiner's parallel-curve formula, so each piece's offset arc length is
 * `length + (r + 0.5) * thickness * turn`.
 */
export function wrapAngles(
  wrap: IAutoMovieModelBend.IWrap,
  links: readonly { readonly start: number; readonly bends: number }[],
  length: number,
  held: number,
): readonly number[] {
  const { along, across, thickness = 0 } = wrap;
  if (
    !(along > 0 && along < Infinity) ||
    !(across > 0 && across < Infinity) ||
    !(thickness >= 0 && thickness < Infinity)
  )
    throw new RangeError("Invalid wrap contour dimensions");
  const angles: number[] = links.map(() => 0);
  if (links.length < 2) return angles;
  if (!(length > 0 && length < Infinity))
    throw new RangeError("Unrepresentable hinge travel");

  const semiAlong: number = 0.5 * along;
  const semiAcross: number = 0.5 * across;
  const dPhi: number = TWO_PI / PIECES;
  const pieces: IPiece[] = new Array<IPiece>(PIECES);
  const headingAtStep = (step: number, phi: number): number => {
    if (step === QUARTER_PIECES) return HALF_PI;
    if (step === HALF_PIECES) return Math.PI;
    if (step === THREE_QUARTER_PIECES) return THREE_HALF_PI;
    if (step === PIECES) return TWO_PI;
    const raw: number = atan2Binary64(
      semiAcross * sinBinary64(phi),
      semiAlong * cosBinary64(phi),
    );
    if (step < HALF_PIECES) return raw < 0 ? 0 : raw;
    if (step < THREE_QUARTER_PIECES)
      return raw < 0 ? raw + TWO_PI : Math.max(Math.PI, raw);
    return raw <= 0 ? raw + TWO_PI : TWO_PI;
  };
  let basePerimeter: number = 0;
  let prevHeading: number = 0;
  for (let i: number = 0; i < PIECES; ++i) {
    const phi0: number = i * dPhi;
    const phiMid: number = (i + 0.5) * dPhi;
    const phi1: number = (i + 1) * dPhi;
    const speed0: number = hypotBinary64(
      semiAlong * cosBinary64(phi0),
      semiAcross * sinBinary64(phi0),
    );
    const speedMid: number = hypotBinary64(
      semiAlong * cosBinary64(phiMid),
      semiAcross * sinBinary64(phiMid),
    );
    const speed1: number = hypotBinary64(
      semiAlong * cosBinary64(phi1),
      semiAcross * sinBinary64(phi1),
    );
    const pieceLength: number = (dPhi / 6) * (speed0 + 4 * speedMid + speed1);
    const nextHeading: number = Math.max(
      prevHeading,
      headingAtStep(i + 1, phi1),
    );
    const turn: number = nextHeading - prevHeading;
    pieces[i] = { length: pieceLength, turn };
    basePerimeter += pieceLength;
    prevHeading = nextHeading;
  }
  if (!(basePerimeter > 0 && basePerimeter < Infinity))
    throw new RangeError("Unrepresentable hinge travel");

  /** Total arc length of the first `rounds` complete wraps (`0 .. rounds - 1`). */
  const roundsLength = (rounds: number): number =>
    rounds * basePerimeter + rounds * rounds * Math.PI * thickness;

  /** Cumulative turning angle in radians after wrapping `way` metres from the held end. */
  const turnAt = (way: number): number => {
    if (way <= 0) return 0;
    if (!(way < Infinity)) throw new RangeError("Unrepresentable hinge travel");
    const halfBase: number = 0.5 * basePerimeter;
    const estimate: number =
      thickness === 0
        ? Math.floor(way / basePerimeter)
        : Math.floor(
            way /
              (halfBase +
                hypotBinary64(
                  halfBase,
                  Math.sqrt(Math.PI) * Math.sqrt(thickness) * Math.sqrt(way),
                )),
          );
    if (
      !Number.isSafeInteger(estimate) ||
      estimate < 0 ||
      estimate > MAX_REPRESENTABLE_ROUNDS
    )
      throw new RangeError("Unrepresentable hinge travel");
    let rounds: number = estimate;
    let len: number = roundsLength(rounds);
    if (!Number.isFinite(len))
      throw new RangeError("Unrepresentable hinge travel");
    let adjustments: number = 0;
    while (rounds > 0 && len > way) {
      const prev: number = rounds - 1;
      const prevLen: number = roundsLength(prev);
      if (
        !(prev < rounds) ||
        !(prevLen < len) ||
        ++adjustments > MAX_ROUND_ADJUSTMENTS
      )
        throw new RangeError("Unrepresentable hinge travel");
      rounds = prev;
      len = prevLen;
    }
    adjustments = 0;
    while (true) {
      const next: number = rounds + 1;
      if (!Number.isSafeInteger(next) || !(next > rounds))
        throw new RangeError("Unrepresentable hinge travel");
      const nextLen: number = roundsLength(next);
      if (nextLen > way) break;
      if (
        next > MAX_REPRESENTABLE_ROUNDS ||
        !Number.isFinite(nextLen) ||
        !(nextLen > len) ||
        ++adjustments > MAX_ROUND_ADJUSTMENTS
      )
        throw new RangeError("Unrepresentable hinge travel");
      rounds = next;
      len = nextLen;
    }
    let remaining: number = way - len;
    const offset: number = (rounds + 0.5) * thickness;
    let turned: number = rounds * TWO_PI;
    if (
      !(remaining >= 0 && remaining < Infinity) ||
      !(offset >= 0 && offset < Infinity) ||
      !(turned >= 0 && turned < Infinity)
    )
      throw new RangeError("Unrepresentable hinge travel");
    for (let i: number = 0; i < PIECES; ++i) {
      const piece: IPiece = pieces[i]!;
      const whole: number = piece.length + offset * piece.turn;
      if (!(whole >= 0 && whole < Infinity))
        throw new RangeError("Unrepresentable hinge travel");
      if (remaining <= whole) {
        const partial: number =
          whole > 0 ? (remaining / whole) * piece.turn : 0;
        const result: number = turned + partial;
        if (!Number.isFinite(result))
          throw new RangeError("Unrepresentable hinge travel");
        return result;
      }
      remaining -= whole;
      turned += piece.turn;
    }
    if (!Number.isFinite(turned))
      throw new RangeError("Unrepresentable hinge travel");
    return turned;
  };

  /** Distribute a branch's total turning angle across its hinge indices. */
  const fillBranch = (
    indices: readonly number[],
    branchLength: number,
    spanOf: (i: number) => readonly [number, number],
  ): void => {
    if (!indices.length || !(branchLength > 0)) return;
    const raw: number[] = indices.map((i): number => {
      const [lo, hi] = spanOf(i);
      return turnAt(hi) - turnAt(lo);
    });
    const rawSum: number = raw.reduce((sum, value) => sum + value, 0);
    const totalDegrees: number = turnAt(branchLength) * DEGREES_PER_RADIAN;
    if (!(rawSum > 0 && totalDegrees > 0 && totalDegrees < Infinity))
      throw new RangeError("Unrepresentable hinge travel");
    const scale: number = totalDegrees / rawSum;
    for (let k: number = 0; k < indices.length; ++k)
      angles[indices[k]!] = raw[k]! * scale;
  };

  if (held === links.length - 1) {
    const indices: number[] = [];
    for (let i: number = 1; i < links.length; ++i) indices.push(i);
    fillBranch(indices, length, (i) => {
      const way: number = length - links[i]!.start;
      return [
        Math.max(0, way - 0.5 * links[i]!.bends),
        Math.min(length, way + 0.5 * links[i - 1]!.bends),
      ];
    });
  } else if (held === 0) {
    const indices: number[] = [];
    for (let i: number = 1; i < links.length; ++i) indices.push(i);
    fillBranch(indices, length, (i) => {
      const way: number = links[i]!.start;
      return [
        Math.max(0, way - 0.5 * links[i - 1]!.bends),
        Math.min(length, way + 0.5 * links[i]!.bends),
      ];
    });
  } else {
    const heldMid: number = links[held]!.start + 0.5 * links[held]!.bends;
    const firstSide: number[] = [];
    for (let i: number = 1; i <= held; ++i) firstSide.push(i);
    fillBranch(firstSide, heldMid, (i) => {
      const way: number = heldMid - links[i]!.start;
      return [
        Math.max(0, way - 0.5 * links[i]!.bends),
        Math.min(heldMid, way + 0.5 * links[i - 1]!.bends),
      ];
    });
    const lastLength: number = length - heldMid;
    const lastSide: number[] = [];
    for (let i: number = held + 1; i < links.length; ++i) lastSide.push(i);
    fillBranch(lastSide, lastLength, (i) => {
      const way: number = links[i]!.start - heldMid;
      return [
        Math.max(0, way - 0.5 * links[i - 1]!.bends),
        Math.min(lastLength, way + 0.5 * links[i]!.bends),
      ];
    });
  }

  return angles;
}

/** One piece of the inner oval contour. */
interface IPiece {
  readonly length: number;
  readonly turn: number;
}

const HALF_PI: number = 0.5 * Math.PI;
const THREE_HALF_PI: number = 1.5 * Math.PI;
const TWO_PI: number = 2 * Math.PI;
const DEGREES_PER_RADIAN: number = 180 / Math.PI;

/**
 * Quadrature stations round the oval: a multiple of 4 so every piece stays within one
 * quadrant (positive turn < pi/2 for any aspect ratio) and Simpson's rule holds arc length
 * within ~1e-8.
 */
const PIECES: number = 360;
const QUARTER_PIECES: number = PIECES / 4;
const HALF_PIECES: number = PIECES / 2;
const THREE_QUARTER_PIECES: number = (3 * PIECES) / 4;

/** Maximum complete wraps whose total turning angle stays exact in safe-integer degrees. */
const MAX_REPRESENTABLE_ROUNDS: number = Math.floor(
  Number.MAX_SAFE_INTEGER / 360,
);

/** Bound on integer round corrections around the closed-form quadratic estimate. */
const MAX_ROUND_ADJUSTMENTS: number = 16;
