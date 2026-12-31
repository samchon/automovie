import {
  AutoMovieGeometryIllinois,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import type { IHumanBreastBase } from "./IHumanBreastBase";
import type { IHumanLimbSkin } from "./IHumanLimbSkin";
import type { IHumanMound } from "./IHumanMound";
import { moundHumanBreast } from "./moundHumanBreast";
import { raiseHumanBust } from "./raiseHumanBust";

/** The points of the breasts stand no farther to the side than this direction, in degrees. */
const SIDE: number = 18;
/**
 * ESTIMATE: up to this share of the half width of the base beside its middle the breast grows clearly steeper, and it is steepest at 0.56.
 * Ribs that fall back faster need a middle still farther out than any breast answers. The steepness then goes on as it grew up to here,
 * so the middle moves on evenly with the ribs and does not jump at the steepest place, and the skin tells what slope is left.
 */
const FARTHEST: number = 0.45;
/** ESTIMATE: beyond this share the point would lie on the edge of its breast. */
const LAST: number = 0.7;
/** Degrees to both sides over which a slope is read. */
const NEAR: number = 0.25;
/**
 * Millimetres on one side. A full width uses two sides and a
 * 0.01 mm trial differences two widths. Its worst residual gain is
 * 4 * 2e-6 / 0.01 = 0.0008 mm/mm against the 0.1 mm calliper.
 */
const POSITION: number = 2e-6;
/**
 * Millimetres per degree. The slope reads the actual skin on both
 * sides of the point, 0.5 degrees apart. Two trial slopes can differ
 * by 2 * 2e-6 / 0.01 = 0.0004 per mm against the 0.005 slope weight.
 */
const SLOPE: number = 2e-6;
/** Degrees beside an earlier answer between which the next one is looked for first. */
const BESIDE: number = 0.5;
const ROUNDS: number = 40;
const NEWTON: number = 8;
/** Finite-difference step in degrees for the 2x2 Jacobian in (point, off). */
const DIFF: number = 0.05;
const DEGREE: number = Math.PI / 180;
const COS_90: Float64Array = Float64Array.from({ length: 91 }, (_, d) => AutoMovieGeometryMath.cos(d * DEGREE));
const SIN_90: Float64Array = Float64Array.from({ length: 91 }, (_, d) => AutoMovieGeometryMath.sin(d * DEGREE));

/** Deterministic degree-3 Taylor cos/sin on [0, 90] degrees (< 2e-11 error, zero trigBinary64 calls). */
function cosSinDeg(deg: number): readonly [cos: number, sin: number] {
  const k: number = deg <= 0 ? 0 : deg >= 90 ? 90 : Math.round(deg);
  const h: number = (deg - k) * DEGREE;
  const h2: number = h * h;
  const ch: number = 1 - 0.5 * h2 + (h2 * h2) / 24;
  const sh: number = h * (1 - h2 / 6);
  const ck: number = COS_90[k]!;
  const sk: number = SIN_90[k]!;
  return [ck * ch - sk * sh, sk * ch + ck * sh];
}

/**
 * Direction of the middle of the left breast from the middle of the chest, in degrees, so that both bust points stand `width` apart on
 * the drawn section.
 *
 * A bust point is the foremost point of its breast (ISO 8559-1, ANSUR 1988). There the skin runs level across the body. The ribs
 * fall back to the side, so the foremost skin lies nearer to the median than the middle of the breast that lifts it, and the middle
 * is laid as far outwards as makes the skin level at the point. Where the ribs fall back too fast for that, it is laid as far as a breast
 * allows. Where the chest is too narrow, the points stand at its sides.
 *
 * @param ribs Skin of the chest without its breasts.
 * @param height How far the middle of the breast stands out of that skin.
 * @param near Direction of the bust point near which it is looked for first.
 * @param scale Share of the absolute error budget allowed by the normalized rib fit.
 * @returns With the direction of the middle, that of the point, how far the point stands before the middle of the chest, and by how many millimetres on a degree the skin
 * still comes forward towards the median there.
 */
export function aimHumanBreast(
  ribs: IHumanLimbSkin, { place, half, fold, upper }: IHumanBreastBase & { readonly place: number }, width: number, height: number,
  near?: number,
  nearOff?: number,
  scale: number = 1,
): { readonly direction: number; readonly point: number; readonly ahead: number; readonly slant: number } {
  // The first point also seeds the next projection. Reserve enough
  // positional accuracy for two independent readings across the
  // half-degree slope stencil. Once seeded, the search uses the
  // full calliper allowance and still checks the slope separately.
  const position: number = (near === undefined ? SLOPE * NEAR : POSITION) * scale;
  const slope: number = SLOPE * scale;
  /** How far beside the last direction the middle lay. */
  let beside: number | undefined = nearOff;
  /** What both breasts add at a direction, with the middle of the left one at another. */
  const lift = (at: number, middle: number): number => height === 0 ? 0 : raiseHumanBust(
    0, { place, half, fold, upper, height, direction: middle }, at, 0);
  const steep = (read: (at: number) => number, at: number): number => (read(at + NEAR) -
    read(at - NEAR)) /
    (2 *
    NEAR);
  const usual: number = FARTHEST * half;
  const most: number = LAST * half;
  const ribAt = (direction: number): { readonly radius: number; readonly turn: number; readonly rise: number; readonly cos: number; readonly sin: number } => {
    const radius: number = ribs.radius(place, direction);
    const [c, s] = cosSinDeg(direction);
    const turn: number = DEGREE * c / s;
    const rise: number = steep((at) => ribs.radius(place, at), direction) + radius * turn;
    return { radius, turn, rise, cos: c, sin: s };
  };
  const aheadOf = (direction: number, { turn, rise }: { readonly turn: number; readonly rise: number }, off: number, centre?: number): number => {
    const middle: number = direction - off;
    return rise + steep((at) => lift(at, middle), direction) + (centre ?? lift(direction, middle)) * turn;
  };
  const slopeOf = (direction: number, rib: { readonly turn: number; readonly rise: number }, off: number, centre: number): number => {
    if (off <= usual) return aheadOf(direction, rib, off, centre);
    const at: number = aheadOf(direction, rib, usual);
    const fall: number = Math.min(0, (at - aheadOf(direction, rib, usual - NEAR)) / NEAR);
    return at + fall * (off - usual);
  };
  // Solve (point, off) simultaneously by damped 2x2 Newton to avoid nested Illinois roots; fall back to bracketed Illinois on boundary/non-convergence.
  if (height > 0) {
    let p: number;
    if (near !== undefined) {
      p = Math.max(SIDE, Math.min(90, near));
    } else {
      const r0: number = ribs.radius(place, 55) + height;
      const share: number = Math.min(1, Math.max(0, width / (2 * Math.max(1, r0))));
      p = Math.max(SIDE, Math.min(89, AutoMovieGeometryMath.acos(share) * 180 / Math.PI));
    }
    let o: number = nearOff !== undefined ? Math.max(Math.max(-usual, p - 90), Math.min(most, nearOff)) : 0;
    const evalState = (point: number, off: number, rib = ribAt(point)) => {
      // The spacing and the middle of the slope stencil use the same
      // projection. The extension beyond the steepest point has its own.
      const centre = lift(point, point - off);
      const total: number = rib.radius + centre;
      const f: number = total * rib.cos - width / 2;
      const g: number = slopeOf(point, rib, off, centre);
      return { rib, total, f, g };
    };
    let cur = evalState(p, o);
    for (let step: number = 0; step < NEWTON; ++step) {
      const least: number = Math.max(-usual, p - 90);
      const clampedHigh: boolean = o >= most - 1e-12 && cur.g > 0;
      const clampedLow: boolean = o <= least + 1e-12 && cur.g < 0;
      const gErr: number = clampedHigh || clampedLow ? 0 : Math.abs(cur.g);
      if (Math.abs(cur.f) <= position && gErr <= slope) {
        const slant: number = o <= usual ? cur.g : aheadOf(p, cur.rib, o);
        return {
          direction: p - o,
          point: p,
          ahead: cur.total * cur.rib.sin,
          slant,
        };
      }
      let fp: number;
      let gp: number;
      let fo: number;
      let go: number;
      const gap = 90 - (p - o);
      if (ribs.angular && !clampedHigh && !clampedLow && o < usual &&
        gap !== half && gap !== half / 2) {
        // Move the whole half-degree stencil with the point, keeping
        // the mound centre fixed within each reading. At fixed offset
        // the opposite mound recedes at twice the angular speed.
        const inner = Math.min(half, Math.max(half / 2, gap));
        const gains = (at: number): readonly [point: number, offset: number] => {
          const [left, a] = moundHumanBreast.slopeZero(half, inner, at - p + o);
          const [right, b] = moundHumanBreast.slopeZero(half, inner, 180 - at - p + o);
          const span = inner === gap ? a + b : 0;
          return [
            ribs.angular!(place, at) - height * (2 * right + span),
            height * (left + right + span),
          ];
        };
        const [rp, ro] = gains(p);
        const [pp, po] = gains(p + NEAR);
        const [mp, mo] = gains(p - NEAR);
        const { cos, sin, turn } = cur.rib;
        fp = rp * cos - cur.total * DEGREE * sin;
        fo = ro * cos;
        gp = (pp - mp) / (2 * NEAR) + rp * turn - cur.total * DEGREE * DEGREE / (sin * sin);
        go = (po - mo) / (2 * NEAR) + ro * turn;
      } else {
        // A moving limit, the extension beyond the steepest slope,
        // or an arbitrary authored skin needs a one-sided reading.
        const dpProbe: number = p + DIFF <= 90 ? DIFF : -DIFF;
        const nextP = evalState(p + dpProbe, o);
        fp = (nextP.f - cur.f) / dpProbe;
        gp = (nextP.g - cur.g) / dpProbe;
        const doProbe: number = o + DIFF <= most ? DIFF : -DIFF;
        const nextO = clampedHigh || clampedLow ? cur : evalState(p, o + doProbe, cur.rib);
        fo = (nextO.f - cur.f) / doProbe;
        go = (nextO.g - cur.g) / doProbe;
      }
      let dp: number;
      let doff: number = 0;
      if (clampedHigh || clampedLow) {
        if (Math.abs(fp) < 1e-12) break;
        dp = -cur.f / fp;
      } else {
        const det: number = fp * go - fo * gp;
        if (Math.abs(det) < 1e-12) break;
        dp = -(go * cur.f - fo * cur.g) / det;
        doff = -(-gp * cur.f + fp * cur.g) / det;
      }
      const cap: number = Math.max(Math.abs(dp), Math.abs(doff));
      const scale: number = cap > 15 ? 15 / cap : 1;
      const errNow: number = Math.abs(cur.f) + gErr;
      let accepted: boolean = false;
      for (let back: number = 0, s: number = scale; back < 4; ++back, s *= 0.5) {
        const candP: number = Math.max(SIDE, Math.min(90, p + s * dp));
        const candLeast: number = Math.max(-usual, candP - 90);
        const candO: number = Math.max(candLeast, Math.min(most, o + s * doff));
        const cand = evalState(candP, candO);
        const candGErr: number = (candO >= most - 1e-12 && cand.g > 0) || (candO <= candLeast + 1e-12 && cand.g < 0)
          ? 0
          : Math.abs(cand.g);
        if (Math.abs(cand.f) + candGErr < errNow || (Math.abs(cand.f) <= position && candGErr <= slope)) {
          p = candP;
          o = candO;
          cur = cand;
          accepted = true;
          break;
        }
      }
      if (!accepted) break;
    }
  }
  /** The skin at a direction, and how far beside it the middle of the breast has to lie. */
  const stand = (
    direction: number,
  ): { readonly radius: number; readonly off: number; readonly slant: number } => {
    const rib = ribAt(direction);
    // The drawing adds both projections. With closely spaced points the other base can still be rising here.
    // The middle of the breast, and with it the reach of both bases, is fixed while the slope is read.
    const ahead = (off: number): number => aheadOf(direction, rib, off);
    // A centre on the other half would exchange the two breasts.
    const least: number = Math.max(-usual, direction - 90);
    let last: number | undefined;
    let slant: number = 0;
    let edge: { readonly slant: number; readonly fall: number } | undefined;
    const read = (off: number): number => {
      if (off <= usual) {
        last = off;
        slant = ahead(off);
        return slant;
      }
      if (!edge) {
        const at: number = ahead(usual);
        edge = { slant: at, fall: Math.min(0, (at - ahead(usual - NEAR)) / NEAR) };
      }
      return edge.slant + edge.fall * (off - usual);
    };
    const off: number = seek(read, least, most, slope, beside) ??
      (ahead(0) > 0 ? most : least);
    beside = off;
    return { radius: rib.radius + lift(direction, direction - off), off, slant: Object.is(last, off) ? slant : ahead(off) };
  };
  // Keep the direction's complete reading when the solver accepts it.
  let last: { direction: number; value: ReturnType<typeof stand> } | undefined;
  const miss = (direction: number): number => {
    const value = stand(direction);
    last = { direction, value };
    return value.radius * cosSinDeg(direction)[0] - width / 2;
  };
  const point: number = seek(miss, SIDE, 90, position, near) ?? SIDE;
  const { radius, off, slant } = last && Object.is(last.direction, point) ? last.value : stand(point);
  return {
    direction: point - off,
    point,
    ahead: radius * cosSinDeg(point)[1],
    slant,
  };
}

export namespace aimHumanBreast {
  /**
   * Eliminate point and centre from the width and half-degree slope
   * equations. A clamped offset follows its active limit. Beyond the
   * steepest permitted slope only the constraint uses the extension,
   * while the residual always measures the physical skin.
   */
  export function differentiate(
    ribs: IHumanLimbSkin, mound: IHumanMound, point: number,
    columns: readonly IHumanLimbSkin[], heightScale: number,
  ): readonly { direction: number; ahead: number; slant: number }[] | undefined {
    const { height, place, half, direction } = mound;
    const off = point - direction;
    const usual = FARTHEST * half;
    const least = Math.max(-usual, point - 90);
    if (!ribs.angular || height <= 0 || point <= SIDE || point >= 90 || off === usual) return undefined;
    const [cos, sin] = cosSinDeg(point);
    const turn = DEGREE * cos / sin;
    // Components are point, offset, then the independent rib and height inputs.
    const sample = (at: number, offset: number) => {
      const middle = point - offset;
      const gap = 90 - middle;
      const inner = Math.min(half, Math.max(half / 2, gap));
      const [left, a] = moundHumanBreast.slopeZero(half, inner, at - middle);
      const [right, b] = moundHumanBreast.slopeZero(half, inner, 180 - at - middle);
      const span = inner === gap ? a + b : 0;
      const lift = raiseHumanBust(0, { ...mound, height: 1, direction: middle }, at, 0);
      return {
        radius: ribs.radius(place, at) + height * lift,
        gains: [
          ribs.angular!(place, at) - height * (2 * right + span),
          height * (left + right + span),
          ...columns.map((column, i) => i === 0 ? lift * heightScale : column.radius(place, at)),
        ],
      };
    };
    const slope = (offset: number) => {
      const centre = sample(point, offset);
      const plus = sample(point + NEAR, offset);
      const minus = sample(point - NEAR, offset);
      return {
        centre,
        value: (plus.radius - minus.radius) / (2 * NEAR) + centre.radius * turn,
        gains: centre.gains.map((gain, j) => (plus.gains[j]! - minus.gains[j]!) / (2 * NEAR)
          + gain * turn - (j === 0 ? centre.radius * DEGREE * DEGREE / (sin * sin) : 0)),
      };
    };
    const actual = slope(off);
    const { radius, gains } = actual.centre;
    const f = gains.map((gain, j) => gain * cos - (j === 0 ? radius * DEGREE * sin : 0));
    let g = actual.gains;
    if (off >= LAST * half - 1e-12 || off <= least + 1e-12) {
      g = g.map((_, j) => j === 1 ? 1 : j === 0 && off <= least + 1e-12 && least === point - 90 ? -1 : 0);
    } else if (off > usual) {
      const edge = slope(usual);
      const before = slope(usual - NEAR);
      const fall = (edge.value - before.value) / NEAR;
      if (fall >= 0) return undefined;
      g = edge.gains.map((gain, j) => j === 1 ? fall : gain + (gain - before.gains[j]!) * (off - usual) / NEAR);
    }
    const det = f[0]! * g[1]! - f[1]! * g[0]!;
    if (!(Math.abs(det) > 1e-12 * Math.max(1, Math.abs(f[0]! * g[1]!), Math.abs(f[1]! * g[0]!)))) return undefined;
    const result = columns.map((_, i) => {
      const j = i + 2;
      const dp = (f[1]! * g[j]! - f[j]! * g[1]!) / det;
      const delta = (f[j]! * g[0]! - f[0]! * g[j]!) / det;
      const total = (rates: readonly number[]) => rates[j]! + rates[0]! * dp + rates[1]! * delta;
      return {
        direction: dp - delta,
        ahead: total(gains) * sin + radius * cos * DEGREE * dp,
        slant: total(actual.gains),
      };
    });
    return result.every(({ direction, ahead, slant }) => Number.isFinite(direction + ahead + slant)) ? result : undefined;
  }
}

/** Where a reading passes zero between two directions. Beside an earlier answer it is found in half the readings, and elsewhere as without one. */
function seek(read: (at: number) => number, least: number, most: number, tolerance: number, near?: number): number | null {
  const beside: number | null = near === undefined
    ? null
    : AutoMovieGeometryIllinois.root(read, Math.max(least, near - BESIDE), Math.min(most, near + BESIDE), tolerance, ROUNDS);
  return beside ?? AutoMovieGeometryIllinois.root(read, least, most, tolerance, ROUNDS);
}
