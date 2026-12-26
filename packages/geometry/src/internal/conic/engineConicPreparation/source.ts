import type { IAutoMovieConicFieldJet } from "../../../geometry/curve/IAutoMovieConicFieldJet";
import type { IAutoMovieConicHermite } from "../../../geometry/curve/IAutoMovieConicHermite";
import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";
import { AD } from "../engineConicFieldJet/AD";
import type { Own } from "./Own";
import { build } from "./build";
import { policy } from "./policy";
import { atan2Binary64, cbrtBinary64 } from "../../binary64/binary64Operations";

const LOG_EMPTY_OWN: readonly number[] = [];

/**
 * Prepare copied station tuples in the source-Hessian algebra.
 *
 * The caller supplies fresh numeric tuples from `fromStation`.
 */
export function source(
  extents: readonly IAutoMovieConicFieldJet.IJet[],
  shoulders: readonly IAutoMovieConicFieldJet.IJet[],
): IAutoMovieViewConic.ICurve<IAutoMovieConicFieldJet.IJet> {
  if (isStationOnly(extents, shoulders))
    return sourceStationOnly(extents, shoulders);
  const own: Own<IAutoMovieConicFieldJet.IJet> = { before: [], after: [] };
  const shared: [
    IAutoMovieConicFieldJet.IJet,
    IAutoMovieConicFieldJet.IJet,
    IAutoMovieConicFieldJet.IJet,
    IAutoMovieConicFieldJet.IJet,
  ] = policy(AD, extents, shoulders, own);
  return build(AD, extents, shoulders, shared, own);
}

/** Whether every extent and shoulder jet has exact `+0` phase derivatives. */
function isStationOnly(
  extents: readonly IAutoMovieConicFieldJet.IJet[],
  shoulders: readonly IAutoMovieConicFieldJet.IJet[],
): boolean {
  if (extents.length !== 4 || shoulders.length !== 4) return false;
  for (let i: number = 0; i < 4; ++i) {
    const e: IAutoMovieConicFieldJet.IJet = extents[i]!;
    const r: IAutoMovieConicFieldJet.IJet = shoulders[i]!;
    if (
      !Object.is(e[2], 0) ||
      !Object.is(e[4], 0) ||
      !Object.is(e[5], 0) ||
      !Object.is(r[2], 0) ||
      !Object.is(r[4], 0) ||
      !Object.is(r[5], 0)
    )
      return false;
  }
  return true;
}

/** Lift a 3-lane station register `(v, ds, dss)` to a 6-lane conic jet. */
function packStation(
  reg: Float64Array,
  slot: number,
): IAutoMovieConicFieldJet.IJet {
  const o: number = slot * 3;
  return [reg[o]!, reg[o + 1]!, 0, reg[o + 2]!, 0, 0];
}

/** Copy a 6-lane station-only jet into a 3-lane register slot. */
function loadStation(
  reg: Float64Array,
  slot: number,
  jet: IAutoMovieConicFieldJet.IJet,
): void {
  const o: number = slot * 3;
  reg[o] = jet[0];
  reg[o + 1] = jet[1];
  reg[o + 2] = jet[3];
}

function add3(reg: Float64Array, d: number, a: number, b: number): void {
  const od: number = d * 3;
  const oa: number = a * 3;
  const ob: number = b * 3;
  reg[od] = reg[oa]! + reg[ob]!;
  reg[od + 1] = reg[oa + 1]! + reg[ob + 1]!;
  reg[od + 2] = reg[oa + 2]! + reg[ob + 2]!;
}

function addConst3(reg: Float64Array, d: number, c: number, a: number): void {
  const od: number = d * 3;
  const oa: number = a * 3;
  reg[od] = c + reg[oa]!;
  reg[od + 1] = 0 + reg[oa + 1]!;
  reg[od + 2] = 0 + reg[oa + 2]!;
}

function addToConst3(reg: Float64Array, d: number, a: number, c: number): void {
  const od: number = d * 3;
  const oa: number = a * 3;
  reg[od] = reg[oa]! + c;
  reg[od + 1] = reg[oa + 1]! + 0;
  reg[od + 2] = reg[oa + 2]! + 0;
}

function sub3(reg: Float64Array, d: number, a: number, b: number): void {
  const od: number = d * 3;
  const oa: number = a * 3;
  const ob: number = b * 3;
  reg[od] = reg[oa]! - reg[ob]!;
  reg[od + 1] = reg[oa + 1]! - reg[ob + 1]!;
  reg[od + 2] = reg[oa + 2]! - reg[ob + 2]!;
}

function subFromConst3(
  reg: Float64Array,
  d: number,
  c: number,
  a: number,
): void {
  const od: number = d * 3;
  const oa: number = a * 3;
  reg[od] = c - reg[oa]!;
  reg[od + 1] = 0 - reg[oa + 1]!;
  reg[od + 2] = 0 - reg[oa + 2]!;
}

function mul3(reg: Float64Array, d: number, a: number, b: number): void {
  const od: number = d * 3;
  const oa: number = a * 3;
  const ob: number = b * 3;
  const a0: number = reg[oa]!;
  const a1: number = reg[oa + 1]!;
  const a3: number = reg[oa + 2]!;
  const b0: number = reg[ob]!;
  const b1: number = reg[ob + 1]!;
  const b3: number = reg[ob + 2]!;
  reg[od] = a0 * b0;
  reg[od + 1] = a1 * b0 + a0 * b1;
  reg[od + 2] = a3 * b0 + 2 * a1 * b1 + a0 * b3;
}

function mulConst3(reg: Float64Array, d: number, c: number, a: number): void {
  const od: number = d * 3;
  const oa: number = a * 3;
  const a0: number = reg[oa]!;
  const a1: number = reg[oa + 1]!;
  const a3: number = reg[oa + 2]!;
  reg[od] = c * a0;
  reg[od + 1] = 0 * a0 + c * a1;
  reg[od + 2] = 0 * a0 + 2 * 0 * a1 + c * a3;
}

function div3(reg: Float64Array, d: number, a: number, b: number): void {
  const od: number = d * 3;
  const oa: number = a * 3;
  const ob: number = b * 3;
  const b0: number = reg[ob]!;
  const b1: number = reg[ob + 1]!;
  const b3: number = reg[ob + 2]!;
  const value: number = reg[oa]! / b0;
  const s: number = (reg[oa + 1]! - value * b1) / b0;
  reg[od] = value;
  reg[od + 1] = s;
  reg[od + 2] = (reg[oa + 2]! - 2 * s * b1 - value * b3) / b0;
}

function divConst3(reg: Float64Array, d: number, a: number, c: number): void {
  const od: number = d * 3;
  const oa: number = a * 3;
  const value: number = reg[oa]! / c;
  const s: number = (reg[oa + 1]! - value * 0) / c;
  reg[od] = value;
  reg[od + 1] = s;
  reg[od + 2] = (reg[oa + 2]! - 2 * s * 0 - value * 0) / c;
}

function divFromConst3(
  reg: Float64Array,
  d: number,
  c: number,
  b: number,
): void {
  const od: number = d * 3;
  const ob: number = b * 3;
  const b0: number = reg[ob]!;
  const b1: number = reg[ob + 1]!;
  const b3: number = reg[ob + 2]!;
  const value: number = c / b0;
  const s: number = (0 - value * b1) / b0;
  reg[od] = value;
  reg[od + 1] = s;
  reg[od + 2] = (0 - 2 * s * b1 - value * b3) / b0;
}

function sqrt3(reg: Float64Array, d: number, a: number): void {
  const od: number = d * 3;
  const oa: number = a * 3;
  const value: number = Math.sqrt(reg[oa]!);
  const twoV: number = 2 * value;
  const s: number = reg[oa + 1]! / twoV;
  reg[od] = value;
  reg[od + 1] = s;
  reg[od + 2] = reg[oa + 2]! / twoV - (s / value) * s;
}

function cbrt3(reg: Float64Array, d: number, a: number): void {
  const od: number = d * 3;
  const oa: number = a * 3;
  const value: number = cbrtBinary64(reg[oa]!);
  const threeSq: number = 3 * (value * value);
  const s: number = reg[oa + 1]! / threeSq;
  reg[od] = value;
  reg[od + 1] = s;
  reg[od + 2] = reg[oa + 2]! / threeSq - 2 * (s / value) * s;
}

/** Weight `r / (1 - r)` in 3-lane station registers. */
function weight3(
  reg: Float64Array,
  d: number,
  r: number,
  tmp: number,
): void {
  subFromConst3(reg, tmp, 1, r);
  div3(reg, d, r, tmp);
}

/** Endpoint curvature `a / (2 w^2 b^2)` in 3-lane station registers. */
function curvature3(
  reg: Float64Array,
  d: number,
  a: number,
  b: number,
  r: number,
  t0: number,
  t1: number,
): void {
  weight3(reg, t0, r, t1);
  mulConst3(reg, t1, 2, t0);
  mul3(reg, t1, t1, t0);
  mul3(reg, t1, t1, b);
  mul3(reg, t1, t1, b);
  div3(reg, d, a, t1);
}

/**
 * Compute one G2 end patch in 3-lane station registers.
 *
 * Register slots `20..49` are call-local scratch owned by `sourceStationOnly`.
 */
function endStationOnly(
  reg: Float64Array,
  aSlot: number,
  bSlot: number,
  rSlot: number,
  sharedSlot: number,
  ownSlot: number,
  aJet: IAutoMovieConicFieldJet.IJet,
  sharedJet: IAutoMovieConicFieldJet.IJet,
): {
  readonly failure: string | null;
  readonly patch: IAutoMovieConicHermite.IPatch<IAutoMovieConicFieldJet.IJet> | null;
} {
  const a0: number = reg[aSlot * 3]!;
  const b0: number = reg[bSlot * 3]!;
  const r0: number = reg[rSlot * 3]!;
  const shared0: number = reg[sharedSlot * 3]!;
  const own0: number = reg[ownSlot * 3]!;
  const validInputs: boolean =
    a0 > 0 &&
    b0 > 0 &&
    own0 > 0 &&
    shared0 > 0 &&
    r0 > 0 &&
    r0 < 1 &&
    shared0 <= own0;
  if (!validInputs)
    return {
      failure:
        "G2 conic end needs positive extents/curvatures and shared curvature no greater than own",
      patch: null,
    };
  if (shared0 === own0) return { failure: null, patch: null };

  // Scratch slots starting at 20.
  const S_TAU: number = 20;
  const S_CONTRAST: number = 21;
  const S_SCALE: number = 22;
  const S_A: number = 23;
  const S_B: number = 24;
  const S_TMP0: number = 25;
  const S_TMP1: number = 26;
  const S_NATIVE: number = 27;
  const S_U: number = 28;
  const S_W: number = 29;
  const S_DEN: number = 30;
  const S_FIRSTW: number = 31;
  const S_MIDDLE: number = 32;
  const S_DIVISOR: number = 33;
  const S_ELEVATED: number = 34;
  const S_VERTICAL: number = 35;
  const S_P: number = 36;
  const S_ROOT: number = 37;
  const S_DEFICIT: number = 38;
  const S_HEIGHT: number = 39;
  const S_WP: number = 40;
  const S_P1Y: number = 41;
  const S_P2X: number = 42;
  const S_P2Y: number = 43;
  const S_W1: number = 44;
  const S_W2: number = 45;

  div3(reg, S_TAU, sharedSlot, ownSlot);
  sub3(reg, S_TMP0, ownSlot, sharedSlot);
  div3(reg, S_CONTRAST, S_TMP0, ownSlot);

  // norm(AD, a, b)
  const normGauge: number = Math.max(Math.abs(a0), Math.abs(b0));
  divConst3(reg, S_TMP0, aSlot, normGauge);
  divConst3(reg, S_TMP1, bSlot, normGauge);
  mul3(reg, S_TMP0, S_TMP0, S_TMP0);
  mul3(reg, S_TMP1, S_TMP1, S_TMP1);
  add3(reg, S_TMP0, S_TMP0, S_TMP1);
  sqrt3(reg, S_TMP0, S_TMP0);
  mulConst3(reg, S_SCALE, normGauge, S_TMP0);

  div3(reg, S_A, aSlot, S_SCALE);
  div3(reg, S_B, bSlot, S_SCALE);

  // budget = ((1e-7 * A) * B) / (A + B)
  mulConst3(reg, S_TMP0, 1e-7, S_A);
  mul3(reg, S_TMP0, S_TMP0, S_B);
  add3(reg, S_TMP1, S_A, S_B);
  div3(reg, S_TMP0, S_TMP0, S_TMP1);

  // x = sqrt(budget / 4)
  divConst3(reg, S_TMP0, S_TMP0, 4);
  sqrt3(reg, S_TMP0, S_TMP0);

  // native = (x / (1 + 2 * x)) * contrast
  mulConst3(reg, S_TMP1, 2, S_TMP0);
  addConst3(reg, S_TMP1, 1, S_TMP1);
  div3(reg, S_TMP0, S_TMP0, S_TMP1);
  mul3(reg, S_NATIVE, S_TMP0, S_CONTRAST);

  subFromConst3(reg, S_U, 1, S_NATIVE);
  weight3(reg, S_W, rSlot, S_TMP0);

  // middleTerm = ((2 * w) * native) * u
  mulConst3(reg, S_TMP0, 2, S_W);
  mul3(reg, S_TMP0, S_TMP0, S_NATIVE);
  mul3(reg, S_TMP0, S_TMP0, S_U);

  // denominator = (u * u + middleTerm) + native * native
  mul3(reg, S_TMP1, S_U, S_U);
  add3(reg, S_DEN, S_TMP1, S_TMP0);
  mul3(reg, S_TMP1, S_NATIVE, S_NATIVE);
  add3(reg, S_DEN, S_DEN, S_TMP1);

  // firstWeight = u + w * native
  mul3(reg, S_TMP0, S_W, S_NATIVE);
  add3(reg, S_FIRSTW, S_U, S_TMP0);

  // middle = firstWeight / sqrt(denominator)
  sqrt3(reg, S_TMP0, S_DEN);
  div3(reg, S_MIDDLE, S_FIRSTW, S_TMP0);

  // divisor = 1 + 2 * middle
  mulConst3(reg, S_TMP0, 2, S_MIDDLE);
  addConst3(reg, S_DIVISOR, 1, S_TMP0);

  // elevated = divisor / 3
  divConst3(reg, S_ELEVATED, S_DIVISOR, 3);

  // vertical = (2 * w) * u + native
  mulConst3(reg, S_TMP0, 2, S_W);
  mul3(reg, S_TMP0, S_TMP0, S_U);
  add3(reg, S_VERTICAL, S_TMP0, S_NATIVE);

  // p = (w * denominator) / (firstWeight * vertical)
  mul3(reg, S_TMP0, S_W, S_DEN);
  mul3(reg, S_TMP1, S_FIRSTW, S_VERTICAL);
  div3(reg, S_P, S_TMP0, S_TMP1);

  cbrt3(reg, S_ROOT, S_TAU);

  // deficit = ((a * native) * native) / denominator
  mul3(reg, S_TMP0, aSlot, S_NATIVE);
  mul3(reg, S_TMP0, S_TMP0, S_NATIVE);
  div3(reg, S_DEFICIT, S_TMP0, S_DEN);

  // height = ((b * native) * vertical) / denominator
  mul3(reg, S_TMP0, bSlot, S_NATIVE);
  mul3(reg, S_TMP0, S_TMP0, S_VERTICAL);
  div3(reg, S_HEIGHT, S_TMP0, S_DEN);

  // weightedP = (2 * middle) * p
  mulConst3(reg, S_TMP0, 2, S_MIDDLE);
  mul3(reg, S_WP, S_TMP0, S_P);

  // points[1][1] = weightedP / divisor
  div3(reg, S_P1Y, S_WP, S_DIVISOR);
  // points[2][0] = 1 / divisor
  divFromConst3(reg, S_P2X, 1, S_DIVISOR);
  // points[2][1] = (weightedP + 1) / divisor
  addToConst3(reg, S_TMP0, S_WP, 1);
  div3(reg, S_P2Y, S_TMP0, S_DIVISOR);

  // weights[1] = elevated / (root * root), weights[2] = elevated / root
  mul3(reg, S_TMP0, S_ROOT, S_ROOT);
  div3(reg, S_W1, S_ELEVATED, S_TMP0);
  div3(reg, S_W2, S_ELEVATED, S_ROOT);

  const native0: number = reg[S_NATIVE * 3]!;
  const deficit0: number = reg[S_DEFICIT * 3]!;
  const height0: number = reg[S_HEIGHT * 3]!;
  const w10: number = reg[S_W1 * 3]!;
  const w20: number = reg[S_W2 * 3]!;
  const p0: number = reg[S_P * 3]!;
  const p1y0: number = reg[S_P1Y * 3]!;
  const p2x0: number = reg[S_P2X * 3]!;
  const p2y0: number = reg[S_P2Y * 3]!;
  const angle: number = atan2Binary64(height0, a0 - deficit0);
  const validPatch: boolean =
    native0 > 0 &&
    deficit0 > 0 &&
    height0 > 0 &&
    w10 > 0 &&
    w20 > 0 &&
    angle > 0 &&
    p0 > 0 &&
    p0 < 1 &&
    p1y0 > 0 &&
    p1y0 < p2y0 &&
    p2y0 < 1 &&
    p2x0 > 0 &&
    p2x0 < 1 &&
    deficit0 < a0;
  if (!validPatch)
    return {
      failure:
        "G2 conic end has no positive native/angular extent or rational weights",
      patch: null,
    };

  const zero: IAutoMovieConicFieldJet.IJet = [0, 0, 0, 0, 0, 0];
  const one: IAutoMovieConicFieldJet.IJet = [1, 0, 0, 0, 0, 0];
  return {
    failure: null,
    patch: {
      extent: aJet,
      deficit: packStation(reg, S_DEFICIT),
      height: packStation(reg, S_HEIGHT),
      native: packStation(reg, S_NATIVE),
      angle,
      curvature: sharedJet,
      points: [
        [zero, [0, 0, 0, 0, 0, 0]],
        [[0, 0, 0, 0, 0, 0], packStation(reg, S_P1Y)],
        [packStation(reg, S_P2X), packStation(reg, S_P2Y)],
        [one, one],
      ],
      weights: [one, packStation(reg, S_W1), packStation(reg, S_W2), one],
    },
  };
}

/** Specialized 3-lane station-jet preparation matching `policy(AD)` + `build(AD)`. */
function sourceStationOnly(
  extents: readonly IAutoMovieConicFieldJet.IJet[],
  shoulders: readonly IAutoMovieConicFieldJet.IJet[],
): IAutoMovieViewConic.ICurve<IAutoMovieConicFieldJet.IJet> {
  // Slots:
  // 0..3: extents[0..3]
  // 4..7: shoulders[0..3]
  // 8..11: ownBefore[0..3]
  // 12..15: ownAfter[0..3]
  // 16..19: shared[0..3]
  // 20..45: scratch for curvature3 / endStationOnly / guides
  const reg: Float64Array = new Float64Array(46 * 3);
  for (let i: number = 0; i < 4; ++i) {
    loadStation(reg, i, extents[i]!);
    loadStation(reg, 4 + i, shoulders[i]!);
  }
  const sharedJets: IAutoMovieConicFieldJet.IJet[] = new Array<IAutoMovieConicFieldJet.IJet>(
    4,
  );
  for (let g: number = 0; g < 4; ++g) {
    const before: number = (g + 3) % 4;
    const after: number = (g + 1) % 4;
    curvature3(reg, 8 + g, g, before, 4 + before, 20, 21);
    curvature3(reg, 12 + g, g, after, 4 + g, 20, 21);
    const chosen: number =
      reg[(8 + g) * 3]! <= reg[(12 + g) * 3]! ? 8 + g : 12 + g;
    const co: number = chosen * 3;
    const so: number = (16 + g) * 3;
    reg[so] = reg[co]!;
    reg[so + 1] = reg[co + 1]!;
    reg[so + 2] = reg[co + 2]!;
    sharedJets[g] = packStation(reg, 16 + g);
  }
  for (let i: number = 0; i < 4; ++i) {
    const e0: number = reg[i * 3]!;
    const r0: number = reg[(4 + i) * 3]!;
    const k0: number = reg[(16 + i) * 3]!;
    const valid: boolean = e0 > 0 && r0 > 0 && r0 < 1 && k0 > 0;
    if (!valid)
      return {
        quarters: [],
        failure:
          "conic quarters need four positive extents/curvatures and shoulders inside (0,1)",
      };
  }
  const quarters: IAutoMovieViewConic.IQuarter<IAutoMovieConicFieldJet.IJet>[] =
    [];
  for (let q: number = 0; q < 4; ++q) {
    const next: number = (q + 1) % 4;
    const aJet: IAutoMovieConicFieldJet.IJet = extents[q]!;
    const bJet: IAutoMovieConicFieldJet.IJet = extents[next]!;
    const rJet: IAutoMovieConicFieldJet.IJet = shoulders[q]!;
    const kqJet: IAutoMovieConicFieldJet.IJet = sharedJets[q]!;
    const knJet: IAutoMovieConicFieldJet.IJet = sharedJets[next]!;

    const start = endStationOnly(
      reg,
      q,
      next,
      4 + q,
      16 + q,
      12 + q,
      aJet,
      kqJet,
    );
    if (start.failure !== null)
      return { quarters: [], failure: `quarter ${q}: ${start.failure}` };
    const terminal = endStationOnly(
      reg,
      next,
      q,
      4 + q,
      16 + next,
      8 + next,
      bJet,
      knJet,
    );
    if (terminal.failure !== null)
      return { quarters: [], failure: `quarter ${q}: ${terminal.failure}` };

    mul3(reg, 20, 16 + q, q);
    mul3(reg, 20, 20, q);
    sub3(reg, 21, q, 20);
    const guide0: IAutoMovieConicFieldJet.IJet = packStation(reg, 21);

    mul3(reg, 20, 16 + next, next);
    mul3(reg, 20, 20, next);
    sub3(reg, 21, next, 20);
    const guide1: IAutoMovieConicFieldJet.IJet = packStation(reg, 21);

    quarters.push({
      extents: [aJet, bJet],
      shoulder: rJet,
      start: start.patch,
      end: terminal.patch,
      guides: [guide0, guide1],
      parameters: LOG_EMPTY_OWN.slice(),
      curvatures: [kqJet, knJet],
    });
  }
  return { quarters, failure: null };
}
