import { AutoMovieGeometryMath } from "@automovie/geometry";

import { HUMAN_PIGMENT_RANGES } from "./HUMAN_PIGMENT_RANGES";
import { HUMAN_SKIN_TISSUE } from "./HUMAN_SKIN_TISSUE";
import type { IHumanPigmentFit } from "./IHumanPigmentFit";
import { humanSkinReflectance } from "./humanSkinReflectance";
import { measureHumanSkinLab } from "./measureHumanSkinLab";

/**
 * Find the melanin and the blood whose skin comes nearest to a measured colour.
 *
 * A net of 7 by 7 pigments covers the admitted range, melanin by its square root and
 * blood by its logarithm. Half of the range around the best one is searched anew until
 * no pigment of the net shows another colour.
 *
 * @param lab Measured CIELAB colour.
 * @param eumelaninShare Eumelanin share of the melanin.
 * @param surface Light that the instrument took from the surface, as a reflectance.
 * @param epidermisMm Epidermis thickness of the measured region, millimetres.
 */
export function fitHumanPigment(
  lab: readonly [number, number, number],
  eumelaninShare: number,
  surface: number,
  epidermisMm: number = HUMAN_SKIN_TISSUE.epidermisMm,
): IHumanPigmentFit {
  const tissue: typeof HUMAN_SKIN_TISSUE = epidermisMm === HUMAN_SKIN_TISSUE.epidermisMm
    ? HUMAN_SKIN_TISSUE
    : { epidermisMm, oxygenation: HUMAN_SKIN_TISSUE.oxygenation };
  const logRatio: number = AutoMovieGeometryMath.log(MOST / LEAST);
  let best: IHumanPigmentFit = {
    melanin: 0,
    haemoglobin: LEAST,
    residual: Infinity,
  };
  let centre: readonly [number, number] = [0.5, 0.5];
  let reach: number = 0.5;
  let worst: number;
  // Clipping can collapse neighbouring columns onto the same boundary.
  const columns: Float64Array = new Float64Array(7);
  const blood: Float64Array = new Float64Array(7);
  for (let round: number = 0; round < 53; ++round) {
    const around: readonly [number, number] = centre;
    const known: boolean = round > 0;
    worst = known ? best.residual : 0;
    let count: number = 0;
    for (let j: number = -3; j <= 3; ++j) {
      const v: number = clip(around[1] + (reach * j) / 3);
      if (count > 0 && v === columns[count - 1]) continue;
      columns[count] = v;
      blood[count++] = LEAST * AutoMovieGeometryMath.exp(v * logRatio);
    }
    let previous: number = -1;
    for (let i: number = -3; i <= 3; ++i) {
      const u: number = clip(around[0] + (reach * i) / 3);
      if (u === previous) continue;
      previous = u;
      const melanin: number = MOST_MELANIN * u * u;
      for (let j: number = 0; j < count; ++j) {
        const v: number = columns[j]!;
        if (known && u === around[0] && v === around[1]) continue;
        const haemoglobin: number = blood[j]!;
        const { rgb }: ReturnType<typeof humanSkinReflectance> =
          humanSkinReflectance(melanin, eumelaninShare, haemoglobin, tissue);
        const [l, a, b]: [number, number, number] =
          measureHumanSkinLab([
            rgb[0] + surface,
            rgb[1] + surface,
            rgb[2] + surface,
          ]);
        const residual: number = AutoMovieGeometryMath.hypot(
          l - lab[0],
          a - lab[1],
          b - lab[2],
        );
        worst = Math.max(worst, residual);
        if (residual < best.residual) {
          best = { melanin, haemoglobin, residual };
          centre = [u, v];
        }
      }
    }
    if (worst - best.residual <= SEEN) break;
    reach /= 2;
  }
  // At binary64 precision keep the achieved residual even for an unreachable colour.
  return best;
}

function clip(value: number): number {
  return Math.min(1, Math.max(0, value));
}

/** Difference of colour far below the one that an eye tells apart, in units of CIELAB. */
const SEEN: number = 0.02;

const MOST_MELANIN: number = HUMAN_PIGMENT_RANGES.melanin[1];

const [LEAST, MOST]: readonly [number, number] = HUMAN_PIGMENT_RANGES.haemoglobin;
