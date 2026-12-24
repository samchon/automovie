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
import { partedOver } from "./partedOver";
import { rootStretch } from "./rootStretch";
import { shiftRates } from "./shiftRates";

/**
 * Go on from what carries a link to the link itself, or say what is missing.
 *
 * A link that came off has a place of its own, as a root has.
 *
 * @param rates Those of the link before it.
 * @param own The curves of its body over the interval.
 * @param from Place in the world from which places are measured, for the first link of a
 *   way, or `null` behind another one.
 */
export function carryRates(
  staging: IAutoMovieResolvedStaging,
  own: IAutoMovieResolvedPieces | undefined,
  interval: IAutoMovieMotionInterval,
  rates: IFrameRates,
  { body, link }: IFrameWay.INode,
  from: IAutoMovieVector3 | null,
): IFrameRates | string {
  const off = partedOver(own, interval).find((one) => one.link === link);
  if (link > 0 && !off)
    return linkRates(rates, staging.bodies[body]!.rig, link, own, interval)
      ?? `A coordinate of ${staging.bodies[body]!.id} passes from one piece of its curve into the next one inside the interval.`;
  const root = rootStretch(
    staging,
    own && off ? { ...own, place: off.place, attitude: off.attitude } : own,
    body,
    interval,
  );
  if (typeof root === "string") return root;
  const place: Float64Array = root.place.coefficients.slice();
  if (from !== null) [from.x, from.y, from.z].forEach((
    value: number,
    c: number,
  ): void => {
    place[4 * c]! -= value;
  });
  const moved: IFrameRates = shiftRates(
    rates,
    curveVariation({ coefficients: place, seconds: root.place.seconds }),
  );
  return {
    place: moved.place,
    turn: multiplyVariation(moved.turn, attitudeVariation(root.attitude)),
  };
}
