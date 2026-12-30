import { AutoMovieGeometryIllinois } from "@automovie/geometry";

import { HUMAN_TAPE_DIRECTIONS } from "./HUMAN_TAPE_DIRECTIONS";
import type { IHumanBreastBase } from "./IHumanBreastBase";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import type { IHumanMound } from "./IHumanMound";
import { aimHumanBreast } from "./aimHumanBreast";
import { moundHumanBreast } from "./moundHumanBreast";
import { raiseHumanBust } from "./raiseHumanBust";
import { tapeHumanSkin } from "./tapeHumanSkin";

const CLOSEST: number = 0.5;

const COS: Float64Array = Float64Array.from(HUMAN_TAPE_DIRECTIONS, ({ cos }) => cos);
const SIN: Float64Array = Float64Array.from(HUMAN_TAPE_DIRECTIONS, ({ sin }) => sin);

function isSymmetricInX(cage: Float64Array): boolean {
  if (cage.length !== 360) return false;
  for (let d: number = 0; d < 90; ++d) {
    if (Math.abs(cage[d]! - cage[180 - d]!) > 1e-12) return false;
    if (d > 0 && Math.abs(cage[360 - d]! - cage[180 + d]!) > 1e-12) return false;
  }
  return true;
}

/** Right chain of the symmetric hull, including both bridges over the median.
 * The apex moves with the projection. A derivative holding it still would
 * describe a different tape, so each trial uses its own aimed section.
 */
function tapeSymmetricHalf(
  radii: Float64Array,
  HALF_HX: Float64Array,
  HALF_HY: Float64Array,
  rear?: { readonly x: Float64Array; readonly y: Float64Array; readonly count: number },
): number | undefined {
  let m: number = rear?.count ?? 0;
  if (rear) {
    HALF_HX.set(rear.x);
    HALF_HY.set(rear.y);
  }
  for (let k: number = rear ? 90 : 0; k <= 180; ++k) {
    const d: number = k < 90 ? 270 + k : k - 90;
    const r: number = radii[d]!;
    if (!(r > 0)) return undefined;
    const x: number = r * COS[d]!;
    const y: number = r * SIN[d]!;
    while (m >= 2) {
      const ax: number = HALF_HX[m - 2]!;
      const ay: number = HALF_HY[m - 2]!;
      const bx: number = HALF_HX[m - 1]!;
      const by: number = HALF_HY[m - 1]!;
      if ((bx - ax) * (y - ay) - (by - ay) * (x - ax) > 0) break;
      --m;
    }
    HALF_HX[m] = x;
    HALF_HY[m] = y;
    ++m;
  }
  let topIdx: number = m - 1;
  while (topIdx > 0 && HALF_HY[topIdx - 1]! >= HALF_HY[topIdx]!) --topIdx;
  let botIdx: number = 0;
  while (botIdx < topIdx && HALF_HY[botIdx + 1]! <= HALF_HY[botIdx]!) ++botIdx;
  let halfLen: number = 0;
  for (let i: number = botIdx; i < topIdx; ++i) {
    const dx: number = HALF_HX[i + 1]! - HALF_HX[i]!;
    const dy: number = HALF_HY[i + 1]! - HALF_HY[i]!;
    halfLen += Math.sqrt(dx * dx + dy * dy);
  }
  const xBot: number = HALF_HX[botIdx]!;
  const xTop: number = HALF_HX[topIdx]!;
  return 2 * (halfLen + (xBot > 0 ? xBot : 0) + (xTop > 0 ? xTop : 0));
}

/**
 * The breasts that fill the tape over the bust on given ribs, with their points as far apart as they were asked for.
 *
 * The tape grows with the height of the breasts and with nothing else here, so ribs have one pair of breasts for a tape. Where the ribs
 * alone are wider than the tape, they have none.
 *
 * @param ribs Skin of the chest without its breasts.
 * @param cage The same, from its middle at `0..359` degrees.
 * @param height Near which the breasts are looked for first.
 */
export function fillHumanBust(
  ribs: IHumanLimbSkin, cage: Float64Array, base: IHumanBreastBase & { readonly place: number },
  { width, girth }: { readonly width: number; readonly girth: number }, height: number,
  measure?: (row: Float64Array) => number,
): IFilled {
  // fitHumanLimb works at a mean radius of 100 mm. A smaller
  // chest has proportionally smaller objective weights. Larger
  // chests still have the same absolute calliper and tape limits.
  const scale = Math.min(1, girth / (2 * Math.PI * 100));
  const tape = measure ?? tapeHumanSkin;
  const scratch: Float64Array = new Float64Array(cage.length);
  // A proposed height from the coupled solve may already fill this
  // cage. Re-aim without the preceding trial's angles so a resumed
  // section is measured identically, including at an active bound.
  if (measure && height > 0 && height <= girth / (2 * Math.PI)) {
    const proposed = fillHumanBust.project(ribs, cage, base, { width, girth }, height, scratch);
    const measured = measure(proposed.full);
    if (Math.abs(measured - girth) <= TAPE * scale) return { ...proposed, girth: measured };
  }
  let near: number | undefined;
  let nearOff: number | undefined;
  const customMap: boolean = cage.map !== Float64Array.prototype.map;
  const symX: boolean = !customMap && isSymmetricInX(cage);
  const hullX: Float64Array = new Float64Array(symX ? 181 : 0);
  const hullY: Float64Array = new Float64Array(symX ? 181 : 0);
  const raised: Uint8Array = new Uint8Array(cage.length);
  // Precompute the invariant rear right-hull prefix (270..359 deg) once per cage; only reuse
  // it when the breast support `[direction - span, direction + span]` stays strictly in `[0..180]`.
  let rearHX: Float64Array | undefined;
  let rearHY: Float64Array | undefined;
  let rearM: number = 0;
  if (symX) {
    rearHX = new Float64Array(96);
    rearHY = new Float64Array(96);
    let ok: boolean = true;
    for (let k: number = 0; k < 90; ++k) {
      const d: number = 270 + k;
      const r: number = cage[d]!;
      if (!(r > 0)) {
        ok = false;
        break;
      }
      const x: number = r * COS[d]!;
      const y: number = r * SIN[d]!;
      while (rearM >= 2) {
        const ax: number = rearHX[rearM - 2]!;
        const ay: number = rearHY[rearM - 2]!;
        const bx: number = rearHX[rearM - 1]!;
        const by: number = rearHY[rearM - 1]!;
        if ((bx - ax) * (y - ay) - (by - ay) * (x - ax) > 0) break;
        --rearM;
      }
      rearHX[rearM] = x;
      rearHY[rearM] = y;
      ++rearM;
    }
    if (!ok) {
      rearHX = undefined;
      rearHY = undefined;
      rearM = 0;
    }
  }
  const rear = rearHX && rearHY && rearM > 0 ? { x: rearHX, y: rearHY, count: rearM } : undefined;
  const span: number = Math.ceil(base.half);
  // For support wholly in front, the symmetric tape reads only 0..90.
  // The other half is needed only for a returned section or a general
  // hull. Evaluate its own offsets in drawing order to keep the last bit.
  const front = (direction: number): boolean => symX && direction >= span && direction <= 90;
  const complete = (filled: IFilled): IFilled => {
    if (filled.mound.height !== 0 && front(filled.mound.direction))
      drawFront(cage, filled.full, filled.mound, true);
    return filled;
  };
  const fill = (out: number, copy: boolean): IFilled => {
    const { direction, point, ahead, slant } = aimHumanBreast(ribs, base, width, out, near, nearOff, scale);
    if (!measure) {
      near = point;
      nearOff = point - direction;
    }
    const mound: IHumanMound = { ...base, height: out, direction };
    let full: Float64Array;
    if (out === 0) {
      full = copy ? cage.slice() : (scratch.set(cage), scratch);
    } else if (customMap) {
      full = cage.map((radius, degree) => raiseHumanBust(radius, mound, degree, 0));
    } else {
      full = copy ? cage.slice() : (scratch.set(cage), scratch);
      if (front(direction)) {
        drawFront(cage, full, mound, false);
        return { mound, full, ahead, slant };
      }
      // Both breasts are compactly supported within `half` degrees of `direction` and `180 - direction`
      // and symmetric across 90 degrees (`degree` <-> `180 - degree`), so evaluate each offset once.
      const n: number = full.length;
      raised.fill(0);
      const start: number = Math.floor(direction - span);
      const end: number = Math.ceil(direction + span);
      const inner: number = Math.min(base.half, Math.max(CLOSEST * base.half, 90 - direction));
      const atZero = moundHumanBreast.prepareZero(base.half, inner);
      const mirrorDir: number = 180 - direction;
      for (let d: number = start; d <= end; ++d) {
        const degree: number = ((d % n) + n) % n;
        const mirror: number = ((180 - degree) % n + n) % n;
        if (raised[degree]) continue;
        let a1: number = degree - direction;
        while (a1 > 180) a1 -= 360;
        while (a1 <= -180) a1 += 360;
        let a2: number = mirrorDir - degree;
        while (a2 > 180) a2 -= 360;
        while (a2 <= -180) a2 += 360;
        raised[degree] = 1;
        full[degree] = (cage[degree]! + out * atZero(a1)) + out * atZero(a2);
        if (!raised[mirror]) {
          raised[mirror] = 1;
          let m1: number = mirror - direction;
          while (m1 > 180) m1 -= 360;
          while (m1 <= -180) m1 += 360;
          let m2: number = mirrorDir - mirror;
          while (m2 > 180) m2 -= 360;
          while (m2 <= -180) m2 += 360;
          full[mirror] = (cage[mirror]! + out * atZero(m1)) + out * atZero(m2);
        }
      }
    }
    return { mound, full, ahead, slant };
  };
  const tapeOf = (filled: IFilled): number => {
    if (!symX) return tape(filled.full);
    const useRear = filled.mound.direction - span >= 0 && filled.mound.direction + span <= 180;
    return tapeSymmetricHalf(filled.full, hullX, hullY, useRear ? rear : undefined) ?? tape(complete(filled).full);
  };
  const tol: number = TAPE * scale;
  // Illinois reads both ends even when the first is a root. Keep the
  // lower end and the last trial only, local to this cage and bracket.
  const search = (
    from: number,
    to: number,
    cachedFrom?: { readonly out: number; readonly err: number; readonly filled: IFilled },
    cachedTo?: { readonly out: number; readonly err: number; readonly filled: IFilled },
  ): {
    readonly filled: IFilled | null;
    readonly lowEnd?: { readonly out: number; readonly err: number; readonly filled: IFilled };
    readonly highEnd?: { readonly out: number; readonly err: number; readonly filled: IFilled };
  } => {
    let lower: IFilled | undefined = cachedFrom?.filled;
    let last: IFilled | undefined = cachedTo?.filled;
    let lowEnd = cachedFrom;
    let highEnd = cachedTo;
    const over = (out: number): number => {
      if (cachedFrom && Object.is(out, cachedFrom.out)) return cachedFrom.err;
      if (cachedTo && Object.is(out, cachedTo.out)) return cachedTo.err;
      const keepLower: boolean = Object.is(out, from);
      const keepUpper: boolean = Object.is(out, to);
      last = fill(out, keepLower || keepUpper);
      const err: number = tapeOf(last) - girth;
      if (keepLower) {
        lower = last;
        lowEnd = { out, err, filled: last };
      }
      if (keepUpper) highEnd = { out, err, filled: last };
      return err;
    };
    const root = AutoMovieGeometryIllinois.root(over, from, to, tol, ROUNDS);
    if (root === null && from !== 0) return { filled: null, lowEnd, highEnd };
    const chosen = root ?? 0;
    if (last && Object.is(chosen, last.mound.height))
      return { filled: { ...last, full: last.full === scratch ? scratch.slice() : last.full }, lowEnd, highEnd };
    if (lower && Object.is(chosen, lower.mound.height)) return { filled: lower, lowEnd, highEnd };
    return { filled: fill(chosen, true), lowEnd, highEnd };
  };
  const maxHeight: number = girth / (2 * Math.PI);
  if (height > NEAR) {
    const beside = search(height - NEAR, height + NEAR);
    if (beside.filled) return complete(beside.filled);
    // Reuse the unbracketed endpoint to halve the fallback search interval without re-evaluating it.
    if (beside.highEnd && beside.highEnd.err < 0 && beside.highEnd.out < maxHeight) {
      const upper = search(beside.highEnd.out, maxHeight, beside.highEnd);
      if (upper.filled) return complete(upper.filled);
    } else if (beside.lowEnd && beside.lowEnd.err > 0) {
      const lower = search(0, beside.lowEnd.out, undefined, beside.lowEnd);
      if (lower.filled) return complete(lower.filled);
    }
  }
  // Starting at zero always returns a section, even for a short tape.
  return complete(search(0, maxHeight).filled!);
}
/** Millimetres beside the last height between which the next one is looked for first. */
const NEAR: number = 1;
/**
 * Millimetres on the tape. Keeps the Illinois height root within 1e-6 mm across
 * unit-scale chest fits while keeping rib-probe residual noise well under the
 * chest fit's 0.002 weight. The finished tape is checked at 0.01 mm.
 */
const TAPE: number = 2e-6;

const ROUNDS: number = 40;

/** The breasts on some ribs, and the section over both. */
interface IFilled {
  /** Full tape already measured on the accepted proposal, when available. */
  readonly girth?: number;
  readonly mound: IHumanMound;
  /** From the middle of the chest to the skin over the breasts, at `0..359` degrees. */
  readonly full: Float64Array;
  /** How far a bust point stands before the middle of the chest, in millimetres. */
  readonly ahead: number;
  /** By how many millimetres on a degree the skin still comes forward towards the median there. */
  readonly slant: number;
}

export namespace fillHumanBust {
  /**
   * Read the trial height of the coupled chest fit. Only the two apex
   * equations remain local. Their bounded solve keeps the same finite
   * slope stencil and pinned-offset fallback as the final measurement.
   */
  export function project(
    ribs: IHumanLimbSkin, cage: Float64Array, base: IHumanBreastBase & { readonly place: number },
    { width, girth }: { readonly width: number; readonly girth: number }, height: number,
    full: Float64Array,
  ): IFilled & { readonly point: number } {
    const scale = Math.min(1, girth / (2 * Math.PI * 100));
    const { direction, ahead, slant, point } = aimHumanBreast(ribs, base, width, height, undefined, undefined, scale);
    const mound: IHumanMound = { ...base, height, direction };
    full.set(cage);
    if (height > 0) {
      if (direction >= Math.ceil(base.half) && direction <= 90) {
        drawFront(cage, full, mound, false);
        drawFront(cage, full, mound, true);
      } else {
        for (let d = 0; d < full.length; ++d)
          full[d] = raiseHumanBust(cage[d]!, mound, d, 0);
      }
    }
    return { mound, full, ahead, slant, point };
  }
}

function drawFront(cage: Float64Array, full: Float64Array, base: IHumanMound, opposite: boolean): void {
  const { height, direction } = base;
  const span = Math.ceil(base.half);
  const start = Math.floor(direction - span);
  const end = Math.ceil(direction + span);
  const first = opposite ? Math.max(91, 180 - end) : start;
  const last = opposite ? 180 - start : Math.min(90, end);
  const inner = Math.min(base.half, Math.max(CLOSEST * base.half, 90 - direction));
  const atZero = moundHumanBreast.prepareZero(base.half, inner);
  const other = 180 - direction;
  for (let d = first; d <= last; ++d)
    full[d] = (cage[d]! + height * atZero(d - direction)) + height * atZero(other - d);
}
