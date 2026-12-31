import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { INumberRates } from "../least-work/INumberRates";
import { PRODUCT_WAYS } from "../least-work/PRODUCT_WAYS";
import { SHORTER } from "../least-work/SHORTER";
import { multiplyVariation } from "../least-work/multiplyVariation";
import { reciprocalVariation } from "../least-work/reciprocalVariation";
import { rootVariation } from "../least-work/rootVariation";
import { turnVariation } from "../least-work/turnVariation";
import { unitVariation } from "../least-work/unitVariation";
import type { ISwingBorder } from "./ISwingBorder";
import type { swingVariation } from "./swingVariation";

/**
 * Bound the size of a swing at a measured border and its first to fourth rate over a part in which its direction
 * passes no corner.
 *
 * The size is the length of the swing over the angle from the middle to the border in its direction. The border is
 * two turns of the pole, one by the azimuth and one by the greatest angle there, and it stays square to the axis of
 * the swing. The product rule of that condition bounds one rate of the azimuth after the other, and the border then
 * bounds the angle. All of it is read in the middle of the part and holds as far as those rates let it.
 *
 * @param x First number of the swing, degrees.
 * @param y Second one.
 * @param seconds Length of the part.
 * @param middle Reads where the direction in the middle of the part passes the border.
 * @returns The bounds with the least size over the part, 0 or less where the swing can reach the middle or only a
 *   shorter part has a bound.
 */
export function borderVariation(
  border: ISwingBorder,
  x: INumberRates,
  y: INumberRates,
  seconds: number,
  middle: () => { readonly part: number; readonly azimuth: number },
): ReturnType<typeof swingVariation> {
  const { degrees, hypot, sin } = AutoMovieGeometryMath;
  const numbers: Float64Array = x.rates.map((rate: number, order: number): number => hypot(rate, y.rates[order]!));
  const nearest: number = hypot(x.begin, y.begin) - numbers[1]! * seconds;
  if (nearest <= 0) {
    const { steepest } = border;
    return {
      rates: numbers[1]! > 0
        ? Float64Array.of(steepest * numbers[0]!, steepest * numbers[1]!, Infinity, Infinity, Infinity)
        : Float64Array.of(steepest * numbers[0]!, 0, 0, 0, 0),
      least: 0,
    };
  }
  const distance: Float64Array = rootVariation(multiplyVariation(numbers, numbers), nearest);
  const direction: Float64Array = unitVariation(numbers, nearest);

  const { part, azimuth } = middle();
  const { angle, facing, tilt } = border.read(part, azimuth);
  const half: number = seconds / 2;
  const speed: number = 1 + tilt;
  // How fast the border leaves the plane of the swing for one radian of azimuth, and half of it at any second.
  const crossing: number = facing / sin(angle);
  const azimuths: Float64Array = Float64Array.of(0, (2 * direction[1]!) / crossing, 0, 0, 0);
  const change: number = half * speed * (speed * azimuths[1]! + direction[1]!) + READING * speed * speed;
  if (change > crossing / 2) return { rates: SHORTER, least: 0 };
  const edgeOf = (): Float64Array =>
    multiplyVariation(turnVariation(azimuths), turnVariation(azimuths.map((rate: number): number => tilt * rate)));
  for (let order: number = 2; order <= 4; ++order)
    azimuths[order] = (2 * multiplyVariation(edgeOf(), direction)[order]!) / crossing;
  const edge: Float64Array = edgeOf();

  // The angle grows by the part of the border's rate along the way out of the middle.
  const angles: Float64Array = new Float64Array(5);
  for (let order: number = 0; order < 4; ++order) {
    const onward: Float64Array = multiplyVariation(turnVariation(angles), direction);
    for (let j: number = 0; j <= order; ++j)
      angles[order + 1]! += PRODUCT_WAYS[order]![j]! * edge[j + 1]! * onward[order - j]!;
  }
  const spread: number = angles[1]! * half + READING * angle;
  if (spread >= angle) return { rates: SHORTER, least: 0 };
  angles[0] = angle + spread;
  return {
    rates: multiplyVariation(
      distance,
      reciprocalVariation(angles.map(degrees), degrees(angle - spread)),
    ),
    least: nearest / degrees(angle + spread),
  };
}

/** Share of the angle, and radians of azimuth, by which the reading in the middle may miss the border. */
const READING: number = 1e-6;
