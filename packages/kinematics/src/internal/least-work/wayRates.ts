import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFrameRates } from "./IFrameRates";
import type { IFrameWay } from "./IFrameWay";
import { attitudeVariation } from "./attitudeVariation";
import { curveVariation } from "./curveVariation";
import { linkRates } from "./linkRates";
import { multiplyVariation } from "./multiplyVariation";
import { piecesDuring } from "./piecesDuring";
import { rootStretch } from "./rootStretch";
import { shiftRates } from "./shiftRates";

/**
 * Bound a frame along its way, seen from the link before its number `common`, or say what
 * is missing.
 *
 * @param from Place in the world from which places are measured when the way begins there.
 */
export function wayRates(
  staging: IAutoMovieResolvedStaging,
  pieces: readonly IAutoMovieResolvedPieces[],
  interval: IAutoMovieMotionInterval,
  { nodes, base, tail }: IFrameWay,
  common: number,
  from: IAutoMovieVector3,
): IFrameRates | string {
  let rates: IFrameRates = { place: new Float64Array(5), turn: Float64Array.of(1, 0, 0, 0, 0) };
  if (nodes.length === 0)
    return shiftRates(rates, Float64Array.of(AutoMovieGeometryVector3.distance(base, from) + tail, 0, 0, 0, 0));
  for (let index: number = common; index < nodes.length; ++index) {
    const { body, link } = nodes[index]!;
    const own: IAutoMovieResolvedPieces | undefined = piecesDuring(pieces, body, interval);
    if (link > 0) {
      const next: IFrameRates | null = linkRates(rates, staging.bodies[body]!.rig, link, own, interval);
      if (next === null)
        return `A coordinate of ${staging.bodies[body]!.id} passes from one piece of its curve into the next one inside the interval.`;
      rates = next;
      continue;
    }
    const root = rootStretch(staging, own, body, interval);
    if (typeof root === "string") return root;
    const place: Float64Array = root.place.coefficients.slice();
    if (index === 0) [from.x, from.y, from.z].forEach((value: number, c: number): void => {
      place[4 * c]! -= value;
    });
    rates = shiftRates(rates, curveVariation({ coefficients: place, seconds: root.place.seconds }));
    rates = { place: rates.place, turn: multiplyVariation(rates.turn, attitudeVariation(root.attitude)) };
  }
  return shiftRates(rates, Float64Array.of(tail, 0, 0, 0, 0));
}
