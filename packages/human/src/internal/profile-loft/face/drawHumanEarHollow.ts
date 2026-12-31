import {
  AutoMovieGeometryUnitStepOperations,
  AutoMovieGeometrySolidVector,
  type AutoMovieGeometryLoftAssembly,
} from "@automovie/geometry";
import type { AutoMovieVector2Tuple, AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanEar } from "./IHumanEar";
import type { traceHumanEar } from "./traceHumanEar";

/** Finest cell as a share of the plate breadth (1.9 mm on the reference ear), bounded for small and large ears. */
const DETAIL_SHARE: number = 1.9 / 34.6;
const DETAIL_BOUNDS: readonly [min: number, max: number] = [1.2, 2.0];
/**
 * Draw the hollow that the left ear leaves in the head, for the concha lies
 * deeper than the skin of the head would run there. Its outer wall is derived
 * directly from the exact back-shell polyline traced by `traceHumanEar`
 * (including `limitHumanOffset`, `rootHumanEar`, `grown` under-skin dive and
 * corner rounding). The clearance is measured before plate placement.
 *
 * @param weights Angular shares of the rays, including authored knots.
 */
export function drawHumanEarHollow(
  ear: IHumanEar,
  traced: readonly ReturnType<typeof traceHumanEar>[],
  weights: readonly number[],
): AutoMovieGeometryLoftAssembly.ISketch {
  const { middle, wide } = ear;
  const detail: number = Math.max(
    DETAIL_BOUNDS[0],
    Math.min(DETAIL_BOUNDS[1], DETAIL_SHARE * wide),
  );
  const aside: number = ASIDE * wide;
  const margin: number = Math.max(MIN_MARGIN, MARGIN_SHARE * wide);
  const open: number = OPEN * wide;
  const columns: readonly (readonly AutoMovieVector2Tuple[])[] = traced.map(({
    section, outward, low: earLow, base: foot, rim, root,
  }): AutoMovieVector2Tuple[] => {
    const far = (point: AutoMovieVector3Tuple): number => AutoMovieGeometrySolidVector.dot(outward, AutoMovieGeometrySolidVector.sub(point, middle));

    // Exact back-shell polyline of the traced ear section from outermost radial extent down to the buried bottom.
    const rz: readonly (readonly [r: number, z: number])[] = section.map((
      point,
    ) => [far(point), point[2]] as const);
    let maxRi: number = 0;
    for (let k: number = 1; k < rz.length; ++k)
      if (rz[k]![0] > rz[maxRi]![0]) maxRi = k;
    const backRadiusAt = (z: number): number => {
      if (z > rz[maxRi]![1]) return rz[maxRi]![0];
      if (z < earLow) return rz.at(-1)![0];
      let least: number = Infinity;
      for (let s = maxRi; s < rz.length - 1; ++s) {
        const [r0, z0] = rz[s]!;
        const [r1, z1] = rz[s + 1]!;
        if ((z0 >= z && z >= z1) || (z1 >= z && z >= z0)) {
          if (z0 === z1) least = Math.min(least, r0, r1);
          else least = Math.min(least, r0 + (z - z0) / (z1 - z0) * (r1 - r0));
        }
      }
      return least === Infinity ? rz.at(-1)![0] : least;
    };

    const over: number = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 1, (ear.head(foot[0], foot[1]) - foot[2]) / (CLEAR * wide) + 1);
    const low: number = Math.max(earLow + margin, Math.min(middle[2], foot[2]) - over * UNDER * wide);
    const wall = (radius: number, z: number): number => {
      const cap = Math.max(0, backRadiusAt(z) - margin);
      const average = (radius + cap) / 2;
      const want = Math.min(radius + aside, average + root * Math.max(0, cap - average));
      return Math.min(cap, Math.max(Math.min(0.05 * aside, cap), want));
    };
    const base = far(foot);
    const edge = far(rim);
    const rLow = wall(base, low);
    const rFoot = wall(base, foot[2]);
    const rRim = wall(edge, rim[2]);
    // Above the concha rim stay inside the rim and the traced back shell so the hollow never breaches head skin outside the auricle.
    const rTop: number = Math.min(rRim, Math.max(0.05 * aside, edge + 0.25 * aside));
    return [
      [0.5 * rLow, low],
      [0.85 * rLow, low],
      [rFoot, foot[2]],
      [rRim, rim[2]],
      [rTop, rim[2] + open],
      [0.5 * rTop, rim[2] + open],
    ];
  });
  const mean = (k: number): AutoMovieVector3Tuple =>
    ear.place([
      middle[0],
      middle[1],
      columns.reduce((sum, column, i) => sum + weights[i]! * column[k]![1], 0),
    ]);
  return {
    detail,
    rows: columns[0]!.map((_, k) =>
      columns.map((column, i) => {
        const [radius, out] = column[k]!;
        const { outward } = traced[i]!;
        return ear.place([middle[0] + radius * outward[0], middle[1] + radius * outward[1], out]);
      }),
    ),
    start: mean(0),
    end: mean(5),
  };
}
/**
 * The hollow lies this far under the floor of the concha and outside its wall, so
 * the two skins do not pass into each other. Where the head's skin runs over this
 * way under the floor, nothing is taken from it. These ways are shares of the
 * breadth of the ear's plate.
 */
const UNDER: number = 0.1734;
const CLEAR: number = 0.0867;
const ASIDE: number = 0.159;
/** Minimum clearance inside the ear's traced back shell as a share of the plate breadth, and physical floor in millimetres independent of sampling detail. */
const MARGIN_SHARE: number = 0.045;
const MIN_MARGIN: number = 0.6;

/** It is open this far over the rim of the concha, as a share of that breadth. */
const OPEN: number = 0.3468;
