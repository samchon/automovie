import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { holderLink } from "../../frame-owners/holderLink";
import { readPose } from "../../frame-moving/readPose";
import type { IPasses } from "../../leg-solving/IPasses";

/**
 * Evaluation error of a curve on one side of a second, in the value and in its rate.
 *
 * Derived from the local seconds since the owning knot, the absolute terms |kᵢ uⁱ| and
 * |i kᵢ uⁱ⁻¹|, the Horner operation count (six for a cubic value, four for its rate) and
 * the rounding of `u = second - times[i]`. It bounds the evaluation error alone; fit error
 * under the declared tolerance is accounted for separately where a fit is compared.
 */
export function curveErrors(
  curve: IAutoMovieStagedCurve,
  second: number,
  side: AutoMovieCompilerSide,
): { readonly values: Float64Array; readonly rates: Float64Array } {
  const { times, width, coefficients, repeats } = curve;
  const passes: number = repeats === undefined ? 1 : repeats.count;
  const spot = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(times, second, side, passes);
  const eps: number = Number.EPSILON;
  const values: Float64Array = new Float64Array(width);
  const rates: Float64Array = new Float64Array(width);
  const ops: number = 16;
  if (spot.outside) {
    const start: number = times[0]!;
    const end: number = times[times.length - 1]!;
    const atStart: boolean = side === "left"
      ? !(start < second)
      : !(start <= second);
    const knot: number = atStart ? 0 : times.length - 2;
    const u: number = atStart ? 0 : end - times[knot]!;
    const au: number = Math.abs(u);
    for (let c: number = 0; c < width; ++c) {
      const at: number = 4 * (width * knot + c);
      const sum: number = Math.abs(coefficients[at]!) +
        Math.abs(coefficients[at + 1]!) * au +
        Math.abs(coefficients[at + 2]!) * au * au +
        Math.abs(coefficients[at + 3]!) * au * au * au;
      const terminal: number = curve.terminal === undefined ? 0 : Math.abs(curve.terminal[c]!);
      const rise: number = repeats === undefined ? 0 : Math.abs(repeats.rise[c]! * (passes - 1));
      values[c] = ops * eps * (sum + terminal + rise);
      rates[c] = 0;
    }
    return { values, rates };
  }
  const knot: number = times[spot.piece]!;
  const u: number = spot.seconds;
  const au: number = Math.abs(u);
  const du: number = eps * (Math.abs(second) + Math.abs(knot) + au);
  for (let c: number = 0; c < width; ++c) {
    const at: number = 4 * (width * spot.piece + c);
    const k0: number = coefficients[at]!;
    const k1: number = coefficients[at + 1]!;
    const k2: number = coefficients[at + 2]!;
    const k3: number = coefficients[at + 3]!;
    const valueTerms: number = Math.abs(k0) + Math.abs(k1) * au + Math.abs(k2) * au * au +
      Math.abs(k3) * au * au * au;
    const rateTerms: number = Math.abs(k1) + 2 * Math.abs(k2) * au + 3 * Math.abs(k3) * au * au;
    const accelTerms: number = 2 * Math.abs(k2) + 6 * Math.abs(k3) * au;
    const rise: number = repeats === undefined ? 0 : Math.abs(repeats.rise[c]! * spot.pass);
    values[c] = ops * eps * (valueTerms + rise) + rateTerms * du;
    rates[c] = ops * eps * rateTerms + accelTerms * du;
  }
  return { values, rates };
}

/** Read one curve on one side of a second, with the evaluation error of each component. */
export function readCurveSide(
  curve: IAutoMovieStagedCurve,
  second: number,
  side: AutoMovieCompilerSide,
): {
  readonly values: Float64Array;
  readonly rates: Float64Array;
  readonly valueError: Float64Array;
  readonly rateError: Float64Array;
} {
  const values: Float64Array = new Float64Array(curve.width);
  const rates: Float64Array = new Float64Array(curve.width);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, values, rates, 0);
  const errors = curveErrors(curve, second, side);
  return { values, rates, valueError: errors.values, rateError: errors.rates };
}

/** The piece of a body that owns a second on one side. */
export function pieceOnSide(
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  second: number,
  side: AutoMovieCompilerSide,
): IAutoMovieResolvedPieces | undefined {
  return pieces.find((piece) =>
    piece.body === body && (side === "left"
      ? piece.interval.start < second && second <= piece.interval.end
      : piece.interval.start <= second && second < piece.interval.end));
}

/** The single piece of a body that owns a second on one side. */
export function requirePieceOnSide(
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  second: number,
  side: AutoMovieCompilerSide,
): IAutoMovieResolvedPieces {
  const found = pieces.filter((piece) =>
    piece.body === body && (side === "left"
      ? piece.interval.start < second && second <= piece.interval.end
      : piece.interval.start <= second && second < piece.interval.end));
  assert.equal(
    found.length,
    1,
    `expected one piece of body ${body} at ${second} s on the ${side}, found ${found.length}`,
  );
  return found[0]!;
}

/** Every knot of a body's pieces and curves, repeats included, with extra seconds. */
export function knotsOf(
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  extra: readonly number[] = [],
): readonly number[] {
  const found: Set<number> = new Set(extra);
  for (const piece of pieces) {
    if (piece.body !== body) continue;
    found.add(piece.interval.start);
    found.add(piece.interval.end);
    for (const curve of [piece.place, piece.attitude, ...piece.coordinates]) {
      if (curve === null) continue;
      const { times, repeats } = curve;
      const passes: number = repeats === undefined ? 1 : repeats.count;
      const period: number = times[times.length - 1]! - times[0]!;
      for (let pass: number = 0; pass < passes; ++pass)
        for (const knot of times)
          found.add(pass === 0 ? knot : knot + pass * period);
    }
  }
  return [...found].sort((a, b) => a - b);
}

/** Whether a second is a knot of a body's piece boundary or any curve of it. */
export function hasKnot(
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  second: number,
): boolean {
  for (const piece of pieces) {
    if (piece.body !== body) continue;
    if (piece.interval.start === second || piece.interval.end === second) return true;
    for (const curve of [piece.place, piece.attitude, ...piece.coordinates]) {
      if (curve === null) continue;
      const { times, repeats } = curve;
      const passes: number = repeats === undefined ? 1 : repeats.count;
      for (let pass: number = 0; pass < passes; ++pass)
        for (const knot of times)
          if (
            (pass === 0 ? knot : knot + pass * (times[times.length - 1]! - times[0]!)) === second
          ) return true;
    }
  }
  return false;
}

/** Require each second to be an actual knot of the body's pieces or curves. */
export function assertHasKnots(
  pieces: readonly IAutoMovieResolvedPieces[],
  body: number,
  required: readonly number[],
): void {
  for (const second of required)
    assert.ok(hasKnot(pieces, body, second), `missing knot at ${second} s for body ${body}`);
}

/** State of a body on one side of a second, in its holder and in the world. */
export interface IBodySide {
  readonly piece: IAutoMovieResolvedPieces;
  readonly holder: number;
  readonly place: ReturnType<typeof readCurveSide> | null;
  readonly attitude: ReturnType<typeof readCurveSide> | null;
  readonly coordinates: readonly (ReturnType<typeof readCurveSide> | null)[];
  readonly still: Float64Array;
  readonly position: Float64Array;
  readonly rotation: Float64Array;
  readonly positionError: Float64Array;
  readonly rotationError: Float64Array;
}

/** World evaluation error of a body's root on one side, following its holder chain. */
function worldErrors(
  pieces: readonly IAutoMovieResolvedPieces[],
  staging: IAutoMovieResolvedStaging,
  body: number,
  second: number,
  side: AutoMovieCompilerSide,
  seen: Set<number>,
): { readonly position: Float64Array; readonly rotation: Float64Array } {
  const piece = requirePieceOnSide(pieces, body, second, side);
  const place = piece.place === null ? null : readCurveSide(piece.place, second, side);
  const attitude = piece.attitude === null ? null : readCurveSide(piece.attitude, second, side);
  const eps: number = Number.EPSILON;
  const ops: number = 32;
  const position: Float64Array = new Float64Array(3);
  const rotation: Float64Array = new Float64Array(4);
  for (let c: number = 0; c < 3; ++c)
    position[c] = place === null ? 0 : place.valueError[c]!;
  for (let c: number = 0; c < 4; ++c)
    rotation[c] = attitude === null ? 0 : attitude.valueError[c]!;
  if (piece.holder !== -1 && !seen.has(body)) {
    seen.add(body);
    const link = holderLink(staging, body, piece.holder);
    if (link !== null && link.body !== -1) {
      const carrier = worldErrors(pieces, staging, link.body, second, side, seen);
      const local = place === null ? new Float64Array(3) : place.values;
      const localSize: number = Math.hypot(local[0]!, local[1]!, local[2]!);
      const carrierRot: number = Math.max(
        carrier.rotation[0]!,
        carrier.rotation[1]!,
        carrier.rotation[2]!,
        carrier.rotation[3]!,
      );
      const carrierPos: number = Math.max(carrier.position[0]!, carrier.position[1]!, carrier.position[2]!);
      const scale: number = Math.max(1, localSize);
      for (let c: number = 0; c < 3; ++c)
        position[c] = position[c]! + carrierPos + localSize * carrierRot * 4 +
          ops * eps * scale;
      for (let c: number = 0; c < 4; ++c)
        rotation[c] = rotation[c]! + carrierRot + ops * eps * 4;
    }
  }
  return { position, rotation };
}

/** Read a body's state on one side of a second. */
export function readBodySide(props: {
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly staging: IAutoMovieResolvedStaging;
  readonly passes: Pick<IPasses, "sweepTree">;
  readonly body: number;
  readonly second: number;
  readonly side: AutoMovieCompilerSide;
}): IBodySide {
  const { pieces, staging, passes, body, second, side } = props;
  const piece = requirePieceOnSide(pieces, body, second, side);
  const place = piece.place === null ? null : readCurveSide(piece.place, second, side);
  const attitude = piece.attitude === null ? null : readCurveSide(piece.attitude, second, side);
  const coordinates = piece.coordinates.map((curve) =>
    curve === null ? null : readCurveSide(curve, second, side));
  const still: Float64Array = Float64Array.from(piece.still);
  const pose = readPose({ passes, staging, pieces, bodies: [body], second, side });
  assert.ok(pose.success, "the body's pose is readable");
  const found = pose.value.bodies.find((one) => one.body === body);
  assert.ok(found !== undefined, `body ${body} has a place at ${second} s on the ${side}`);
  const errors = worldErrors(pieces, staging, body, second, side, new Set());
  return {
    piece,
    holder: piece.holder,
    place,
    attitude,
    coordinates,
    still,
    position: Float64Array.of(found.root.position.x, found.root.position.y, found.root.position.z),
    rotation: Float64Array.of(
      found.root.rotation.x,
      found.root.rotation.y,
      found.root.rotation.z,
      found.root.rotation.w,
    ),
    positionError: errors.position,
    rotationError: errors.rotation,
  };
}

/** Require two movements to read the same bits for a body at the given seconds on both sides. */
export function assertSameBits(
  actual: readonly IAutoMovieResolvedPieces[],
  expected: readonly IAutoMovieResolvedPieces[],
  body: number,
  seconds: readonly number[],
  sides: readonly AutoMovieCompilerSide[] = ["left", "right"],
): void {
  for (const second of seconds)
    for (const side of sides) {
      const one = pieceOnSide(actual, body, second, side);
      const other = pieceOnSide(expected, body, second, side);
      assert.equal(one !== undefined, other !== undefined, `piece presence at ${second} s ${side}`);
      if (one === undefined || other === undefined) continue;
      assert.deepEqual(one.interval, other.interval, `interval at ${second} s ${side}`);
      const read = (
        piece: IAutoMovieResolvedPieces,
      ): readonly (readonly number[])[] => [
        ...(piece.place === null ? [] : [Array.from(readCurveSide(piece.place, second, side).values)]),
        ...(piece.attitude === null ? [] : [Array.from(readCurveSide(piece.attitude, second, side).values)]),
        ...piece.coordinates.map((curve, coordinate) => curve === null
          ? [piece.still[coordinate]!]
          : Array.from(readCurveSide(curve, second, side).values)),
        ...(piece.place === null ? [] : [Array.from(readCurveSide(piece.place, second, side).rates)]),
        ...(piece.attitude === null ? [] : [Array.from(readCurveSide(piece.attitude, second, side).rates)]),
        ...piece.coordinates.map((curve, coordinate) => curve === null
          ? [0]
          : Array.from(readCurveSide(curve, second, side).rates)),
      ];
      const a = read(one);
      const b = read(other);
      assert.equal(a.length, b.length, `component count at ${second} s ${side}`);
      for (let i: number = 0; i < a.length; ++i)
        for (let j: number = 0; j < a[i]!.length; ++j)
          assert.ok(
            Object.is(a[i]![j], b[i]![j]),
            `bits differ at ${second} s ${side} row ${i} component ${j}: ${a[i]![j]} vs ${b[i]![j]}`,
          );
    }
}

/** Options for the one-sided continuity sweep over a body's knots. */
export interface IKnotContinuity {
  readonly pieces: readonly IAutoMovieResolvedPieces[];
  readonly staging: IAutoMovieResolvedStaging;
  readonly passes: Pick<IPasses, "sweepTree">;
  readonly body: number;
  readonly seconds?: readonly number[];
  /** Seconds at which a value jump is authored or expected. */
  readonly allowValueJumpAt?: readonly number[];
  /** Seconds at which a rate jump is authored or expected (e.g. a lock entry). */
  readonly allowRateJumpAt?: readonly number[];
  /** Additional continuity tolerance from a fit, accounted separately from evaluation error. */
  readonly fitValueTolerance?: number;
  readonly fitRateTolerance?: number;
  readonly fitPositionTolerance?: number;
  readonly fitOrientationTolerance?: number;
}

/**
 * Check a body at every knot on both sides.
 *
 * Each side's owning piece is selected separately. Values and rates of every coordinate,
 * including still coordinates, and the world position and normalized orientation are
 * compared with the sum of both sides' derived evaluation errors (plus an explicitly
 * declared fit tolerance where the handoff between two fits is checked). Authored value
 * or rate jumps are skipped only at the seconds named for them.
 */
export function assertKnotSides(options: IKnotContinuity): void {
  const {
    pieces, staging, passes, body, seconds = [], allowValueJumpAt = [], allowRateJumpAt = [],
    fitValueTolerance = 0, fitRateTolerance = 0, fitPositionTolerance = 0,
    fitOrientationTolerance = 0,
  } = options;
  const knots = knotsOf(pieces, body, seconds);
  for (const second of knots) {
    const left = pieceOnSide(pieces, body, second, "left");
    const right = pieceOnSide(pieces, body, second, "right");
    if (left === undefined || right === undefined) continue;
    const a = readBodySide({ pieces, staging, passes, body, second, side: "left" });
    const b = readBodySide({ pieces, staging, passes, body, second, side: "right" });
    const allowValue: boolean = allowValueJumpAt.includes(second);
    const allowRate: boolean = allowRateJumpAt.includes(second);
    for (let c: number = 0; c < a.coordinates.length; ++c) {
      const one = a.coordinates[c];
      const other = b.coordinates[c];
      if (one === null || other === null) {
        assert.equal(one === null, other === null, `coordinate ${c} curve presence at ${second} s`);
        assert.ok(
          Object.is(a.still[c], b.still[c]),
          `still coordinate ${c} changed at ${second} s: ${a.still[c]} vs ${b.still[c]}`,
        );
        continue;
      }
      if (!allowValue)
        for (let i: number = 0; i < one.values.length; ++i) {
          const bound: number = one.valueError[i]! + other.valueError[i]! + fitValueTolerance;
          const difference: number = Math.abs(one.values[i]! - other.values[i]!);
          assert.ok(
            difference <= bound,
            `value jump at ${second} s coordinate ${c}: ${difference} > ${bound}`,
          );
        }
      if (!allowRate)
        for (let i: number = 0; i < one.rates.length; ++i) {
          const bound: number = one.rateError[i]! + other.rateError[i]! + fitRateTolerance;
          const difference: number = Math.abs(one.rates[i]! - other.rates[i]!);
          assert.ok(
            difference <= bound,
            `rate jump at ${second} s coordinate ${c}: ${difference} > ${bound}`,
          );
        }
    }
    if (!allowValue) {
      for (let c: number = 0; c < 3; ++c) {
        const bound: number = a.positionError[c]! + b.positionError[c]! + fitPositionTolerance;
        const difference: number = Math.abs(a.position[c]! - b.position[c]!);
        assert.ok(
          difference <= bound,
          `position jump at ${second} s axis ${c}: ${difference} > ${bound}`,
        );
      }
      // A normalized orientation is compared up to its sign, the same rotation being both q and -q.
      const forward: number[] = Array.from({ length: 4 }, (_, c) =>
        Math.abs(a.rotation[c]! - b.rotation[c]!));
      const backward: number[] = Array.from({ length: 4 }, (_, c) =>
        Math.abs(a.rotation[c]! + b.rotation[c]!));
      const signed: readonly number[] = forward.reduce((x, y) => x + y, 0) <=
          backward.reduce((x, y) => x + y, 0)
        ? forward
        : backward;
      for (let c: number = 0; c < 4; ++c) {
        const bound: number = a.rotationError[c]! + b.rotationError[c]! +
          fitOrientationTolerance;
        assert.ok(
          signed[c]! <= bound,
          `orientation jump at ${second} s component ${c}: ${signed[c]} > ${bound}`,
        );
      }
    }
  }
}

/** Check that a curve holds its end value with zero rate outside its own times. */
export function assertOuterHolds(
  curve: IAutoMovieStagedCurve,
  seconds: readonly number[],
): void {
  const { times, width, coefficients } = curve;
  const start: number = times[0]!;
  const end: number = times[times.length - 1]!;
  const startValues: number[] = [];
  const endValues: number[] = [];
  for (let c: number = 0; c < width; ++c) {
    const first: number = 4 * c;
    const last: number = 4 * (width * (times.length - 2) + c);
    const span: number = end - times[times.length - 2]!;
    startValues.push(coefficients[first]!);
    endValues.push(
      ((coefficients[last + 3]! * span + coefficients[last + 2]!) * span +
        coefficients[last + 1]!) * span + coefficients[last]!,
    );
  }
  for (const second of seconds) {
    const side: AutoMovieCompilerSide = second < start ? "right" : "left";
    const values: Float64Array = new Float64Array(width);
    const rates: Float64Array = new Float64Array(width);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, values, rates, 0);
    const expected: readonly number[] = second < start ? startValues : endValues;
    const edge: number = second < start ? start : end;
    for (let c: number = 0; c < width; ++c) {
      const bound: number = curveErrors(curve, edge, second < start ? "right" : "left").values[c]!;
      assert.ok(
        Math.abs(values[c]! - expected[c]!) <= bound,
        `held value at ${second} s component ${c}`,
      );
      assert.ok(Object.is(rates[c], 0), `held rate at ${second} s component ${c} is zero`);
    }
  }
}
