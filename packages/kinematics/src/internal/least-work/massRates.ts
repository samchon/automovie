import { massGroup } from "../frame-reading/massGroup";
import type { IFrameRates } from "./IFrameRates";
import type { IRateGround } from "./IRateGround";
import { frameWay } from "./frameWay";
import { massCentres } from "./massCentres";
import { wayRates } from "./wayRates";

/**
 * Bound the common mass of some bodies and of all that they carry, or say what is missing.
 *
 * It is the mean of the centres of all links by their masses, so the same mean of their
 * bounds bounds it. Its axes are those of the world. What came off counts no more.
 */
export function massRates(
  { staging, pieces, interval, relations, common, from }: IRateGround,
  bodies: Int32Array,
): IFrameRates | string {
  if (relations === null)
    return "The relations that hold are not given, so what the bodies of a common mass carry is not known.";
  const place: Float64Array = new Float64Array(5);
  let total: number = 0;
  for (const body of massGroup(relations, bodies)) {
    const centres = massCentres(staging, body);
    if (centres === null)
      return `The mass of ${staging.bodies[body]!.id} is not known, and a frame lies on a common mass to which it belongs.`;
    for (const { mass, frame } of centres) {
      const way = frameWay(staging, pieces, frame, interval);
      if (typeof way === "string") return way;
      if (!way.nodes.some((node) => node.body === body && node.link === 0))
        continue;
      const rates: IFrameRates | string = wayRates(
        staging,
        pieces,
        interval,
        way,
        common,
        from,
      );
      if (typeof rates === "string") return rates;
      total += mass;
      for (let order: number = 0; order < 5; ++order)
        place[order]! += mass * rates.place[order]!;
    }
  }
  if (total === 0) return "A frame lies on a common mass that weighs nothing.";
  return {
    place: place.map((sum: number): number => sum / total),
    turn: Float64Array.of(1, 0, 0, 0, 0),
  };
}
