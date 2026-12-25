import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedEvent,
} from "@automovie/interface";

import type { ITimed } from "../leg-solving/ITimed";
import { impactsAt } from "./impactsAt";
import { strikesAt } from "./strikesAt";

/**
 * List the declared impacts of a movement, as the motion tells them.
 *
 * What is wrong with one was told when its bodies were moved.
 *
 * @param end Second behind which nothing counts.
 */
export function eventsOfImpacts(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  end: number,
): readonly IAutoMovieStagedEvent[] {
  return [...strikesAt(timed)].flatMap(([second, strikes]) => (second > end ? [] : impactsAt(timed, pieces, strikes).value.met).map(
    (
      { strike: { statement, a, b }, point, normal, impulse, speed },
    ): IAutoMovieStagedEvent => ({
      second, kind: "impact", point, normal, impulse, speed,
      statement: timed.staging.statements[statement]!.address,
      bodies: Int32Array.from(new Set([a.body, b.body].filter((body) => body !== -1))),
      // The writer of the motion knows the numbers of its relations.
      relation: -1,
    }),
  ));
}
