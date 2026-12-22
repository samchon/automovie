import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairCranium } from "../hair-surface/IHumanHairCranium";
import { HUMAN_HAIR_FOLD } from "./HUMAN_HAIR_FOLD";

/**
 * Round a fold where a combed or wound guide catches on a protrusion.
 *
 * Cut equal distances off the incident edges. The chord then bisects the
 * turn. Half the shorter edge leaves room for rounding at both ends. Keep
 * the original contact if the chord would go through skin. Work before
 * cutting to length so the rest of the curl supplies the consumed arc.
 *
 * @param cranium The same rest head and ears used by the comb.
 * @param points Root to tip, flat triples in metres, edited in place.
 * @returns Whether the path changed and needs its length checked.
 */
export function roundHumanHairTurns(
  cranium: IHumanHairCranium,
  points: number[],
): boolean {
  let changed: boolean = false;
  const cx: number = cranium.centre[0];
  const cy: number = cranium.centre[1];
  const cz: number = cranium.centre[2];
  function outside(px: number, py: number, pz: number): boolean {
    const rx: number = px - cx;
    const ry: number = py - cy;
    const rz: number = pz - cz;
    const rLen: number = Math.hypot(rx, ry, rz);
    return rLen > 0 && rLen >= (cranium.radius([rx / rLen, ry / rLen, rz / rLen]) ?? 0);
  }
  const foldLimit: number = 2 * HUMAN_HAIR_FOLD * HUMAN_HAIR_FOLD;
  for (let i: number = 3; i + 3 < points.length; i += 3) {
    const bx: number = points[i - 3]!;
    const by: number = points[i - 2]!;
    const bz: number = points[i - 1]!;
    const kx: number = points[i]!;
    const ky: number = points[i + 1]!;
    const kz: number = points[i + 2]!;
    const ax: number = points[i + 3]!;
    const ay: number = points[i + 4]!;
    const az: number = points[i + 5]!;
    const inX: number = kx - bx;
    const inY: number = ky - by;
    const inZ: number = kz - bz;
    const outX: number = ax - kx;
    const outY: number = ay - ky;
    const outZ: number = az - kz;
    const a: number = Math.hypot(inX, inY, inZ);
    const b: number = Math.hypot(outX, outY, outZ);
    const cosine: number = (inX * outX + inY * outY + inZ * outZ) / (a * b);
    if (cosine > HUMAN_HAIR_FOLD) continue;
    // Back off the cut while it crosses the ear. Stop once the displacement
    // can no longer be resolved at the scale of the figure.
    const resolution: number = SQRT_EPS * Math.max(a, b, Math.hypot(kx, ky, kz));
    // cos(turn / 2)^2 = (1 + cos(turn)) / 2. If even the bisected
    // turn folds, remove the backtrack and recheck both joins.
    if (1 + cosine <= foldLimit) {
      if (
        Math.hypot(ax - bx, ay - by, az - bz) > resolution &&
        cranium.obstruct([bx, by, bz], [ax, ay, az]) === null
      ) {
        points.splice(i, 3);
        changed = true;
        i = Math.max(0, i - 6);
      }
      continue;
    }
    for (let reach: number = Math.min(a, b) / 2; reach > resolution; reach /= 2) {
      const ra: number = reach / a;
      const rb: number = reach / b;
      const fx: number = kx - ra * inX;
      const fy: number = ky - ra * inY;
      const fz: number = kz - ra * inZ;
      const tx: number = kx + rb * outX;
      const ty: number = ky + rb * outY;
      const tz: number = kz + rb * outZ;
      if (Math.hypot(tx - fx, ty - fy, tz - fz) <= resolution) break;
      const from: AutoMovieVector3Tuple = [fx, fy, fz];
      const to: AutoMovieVector3Tuple = [tx, ty, tz];
      if (!outside(fx, fy, fz) || !outside(tx, ty, tz) || cranium.obstruct(from, to) !== null)
        continue;
      points.splice(i, 3, fx, fy, fz, tx, ty, tz);
      changed = true;
      i += 3;
      break;
    }
  }
  return changed;
}

const SQRT_EPS: number = Math.sqrt(Number.EPSILON);
