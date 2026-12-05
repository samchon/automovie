import { AutoMovieEngineLoftViewFullSource, AutoMovieEngineMath } from "@automovie/engine";
import type { IAutoMovieLoftViewFullSource, IAutoMovieViewPart } from "@automovie/interface";
import type { AutoMovieHumanNativeScaleProfile as Profile } from "../../../generation/AutoMovieHumanNativeScaleProfile";
import { humanNativeScaleProfileCentre } from "../../shape-curves/native-scale-profile/humanNativeScaleProfileCentre";
import { humanNativeSourceLawTranslate } from "../../conic/native-source-law/humanNativeSourceLawTranslate";

/** Keep generous proximal thigh sections on their own sides of the median. */
export function separateHumanF1Thighs(
  left: IAutoMovieViewPart,
  right: IAutoMovieViewPart,
  knee: number,
): [IAutoMovieViewPart, IAutoMovieViewPart] {
  const read: IAutoMovieLoftViewFullSource.IReader =
    AutoMovieEngineLoftViewFullSource.create(left);
  const stations: number[] = left.side.positive.knots
    .map(({ station }): number => station)
    .filter((s: number): boolean => s >= read.domain[0] && s <= knee);
  if (stations.length < 2) return [left, right];
  const laterals: number[] = stations.map((s: number): number =>
    Math.abs(left.axis.at(s).v[2]),
  );
  // An axis on the median plane has no lateral direction to separate along.
  if (laterals.some((lateral: number): boolean => lateral === 0))
    return [left, right];
  const gaps: number[] = stations.map(
    (s: number, i: number): number =>
      (CLEARANCE_MM - medial(read, s)) / laterals[i]!,
  );
  if (
    gaps.every((gap: number): boolean => gap <= 0) ||
    gaps.at(-1)! > -CLEARANCE_MM
  )
    return [left, right];
  const reach: Profile.ICentre = humanNativeScaleProfileCentre(
    stations,
    stations.map((): number => 0),
    gaps,
  );
  return [move(left, 1), move(right, -1)];

  function move(part: IAutoMovieViewPart, side: 1 | -1): IAutoMovieViewPart {
    const sign: number = Math.sign(side * part.axis.at(stations[0]!).v[2]);
    return humanNativeSourceLawTranslate(part, {
      breaks: reach.breaks,
      jet: (station: number): Profile.IJet => {
        if (station >= stations.at(-1)!)
          return { value: [0, 0], first: [0, 0], second: [0, 0] };
        const sample: Profile.IJet = reach.jet(station);
        const [offset, slope, bend]: [number, number, number] =
          smoothPositive(sample.value[1]);
        const first: number = sample.first[1];
        return {
          value: [0, sign * offset],
          first: [0, sign * slope * first],
          second: [
            0,
            sign * (bend * first * first + slope * sample.second[1]),
          ],
        };
      },
    });
  }
}

// The two medial walls aim for a combined 1 mm gap. In F1 the active
// displacement fades before the lower thigh.
const CLEARANCE_MM: number = 0.5;

/** Locate the medial support from the complete surface, including its offsets. */
function medial(
  source: IAutoMovieLoftViewFullSource.IReader,
  station: number,
): number {
  const count: number = 128;
  const step: number = (2 * Math.PI) / count;
  const point = source.pointAt(station);
  const at = (phase: number): number => point(phase)[2];
  let clock: number = 0;
  let low: number = at(0);
  for (let i: number = 1; i < count; ++i) {
    const z: number = at(i * step);
    if (z < low) [clock, low] = [i * step, z];
  }
  const refined = AutoMovieEngineMath.bracketedMinimum(
    at,
    clock - step,
    clock + step,
    1e-7,
  );
  return Math.min(low, refined.value);
}

/** Smooth max(x, 0) from above, matching both endpoint jets. */
function smoothPositive(x: number): [number, number, number] {
  if (x <= -CLEARANCE_MM) return [0, 0, 0];
  if (x >= CLEARANCE_MM) return [x, 1, 0];
  const t: number = x / CLEARANCE_MM;
  return [
    (x + CLEARANCE_MM * (3 / 8 + (3 * t * t) / 4 - t ** 4 / 8)) / 2,
    (1 + (3 * t) / 2 - t ** 3 / 2) / 2,
    ((3 / 4) * (1 - t * t)) / CLEARANCE_MM,
  ];
}
