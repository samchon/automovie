import type { IAutoMovieResolvedStaging } from "@automovie/interface";

import { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import type { ILegPlayed } from "./ILegPlayed";
import { preparePlaces } from "./preparePlaces";

/**
 * Tell of which second and of which bodies the findings of a leg speak, and lead each to its place in
 * the declaration.
 *
 * Another reading of the staging can have left out other parts, so its places are not those of this
 * one. A finding without a second speaks of the time from the begin of its statement on. Of several
 * passes of one statement the first one counts, because the place does not tell which is meant.
 *
 * @param staging The staging as it was read.
 * @param placesOf Its places, for a caller that tells more than once.
 */
export function placeTold(
  staging: IAutoMovieResolvedStaging,
  { reads, schedule: { seconds }, staging: played }: Pick<AutoMovieKinematicsStepPlaying.ITimed, "reads" | "schedule" | "staging">,
  told: readonly ILegPlayed.IRemark[],
  placesOf: ReturnType<typeof preparePlaces> = preparePlaces(staging),
): readonly AutoMovieKinematicsStepPlaying.ITold[] {
  return told.map(({ finding, second }) => {
    const { segments } = finding;
    const placed: AutoMovieKinematicsStepPlaying.IFinding = {
      ...finding,
      segments: AutoMovieKinematicsStagingReading.locate({ staging, segments }),
    };
    if (segments[0] === "bodies") {
      const body: string | undefined = typeof segments[1] === "number"
        ? staging.staging.bodies[segments[1]]?.id
        : undefined;
      return {
        finding: placed,
        second,
        bodies: body === undefined ? [] : [body],
      };
    }
    const spoken: readonly number[] = placesOf(segments);
    if (spoken.length === 0) return { finding: placed, second, bodies: [] };
    const begins: readonly number[] = spoken.map((number) => {
      const { from } = played.statements[number]!;
      return from === -1 ? Infinity : seconds[from]!;
    });
    const bodies: ReadonlySet<string> = new Set(
      spoken.flatMap((number) =>
        Array.from(
          reads.statements[number]!.changes,
          (body) => played.bodies[body]!.id,
        ),
      ),
    );
    return {
      finding: placed,
      second: second ?? Math.min(...begins),
      bodies: [...bodies],
    };
  });
}
