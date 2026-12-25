import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { IPasses } from "./IPasses";
import type { IRetimed } from "./IRetimed";
import type { IRound } from "./IRound";
import { compareScores } from "./compareScores";

/**
 * How often the movement of one step is worked out again at one set of seconds. ASSUMED: each time costs
 * as much as the first one, and what is still open is told.
 */
const REPAIRS: number = 2;

/**
 * Work a movement out, and again as long as that makes it better, and keep the best one.
 *
 * Each repair begins at the movement before it and knows everything that this one has shown. All
 * that is missed counts together, so a repair that breaks something stronger is not taken and ends
 * the work. What is still open then is told.
 *
 * @template Round What one time of work has made.
 * @param props.play Works the movement out from the best one, or from its begin when there is
 *   none. A round that asks for other seconds ends the work.
 * @param props.tell Told what is wrong with a repair that found no movement.
 */
export function runRounds<Round extends IRound>(props: {
  readonly play: (
    best: Round | null,
  ) => IAutoMovieStagingResult<Round | IRetimed>;
  readonly tell: IPasses["tell"];
}): IAutoMovieStagingResult<IBest<Round> | IRetimed> {
  const first: IAutoMovieStagingResult<Round | IRetimed> = props.play(null);
  if (!first.success) return first;
  if (isRetimed(first.value)) return { success: true, value: first.value };
  let best: Round = first.value;
  let rounds: number = 0;
  while (rounds < REPAIRS && best.score.length > 0 && best.open.length > 0) {
    ++rounds;
    const next: IAutoMovieStagingResult<Round | IRetimed> = props.play(best);
    if (!next.success) {
      next.errors.forEach((finding) => props.tell(finding));
      break;
    }
    if (isRetimed(next.value)) return { success: true, value: next.value };
    if (compareScores(next.value.score, best.score) >= 0) break;
    // Stop when the leading rank's worst miss fails to drop by a meaningful share.
    const prevLead: number = best.score[0]?.misses[0] ?? 0;
    const nextLead: number =
      next.value.score[0]?.rank === best.score[0]?.rank
        ? (next.value.score[0]?.misses[0] ?? 0)
        : 0;
    const improved: boolean =
      next.value.score.length < best.score.length ||
      next.value.score[0]?.rank !== best.score[0]?.rank ||
      nextLead < 0.99 * prevLead;
    best = next.value;
    if (!improved) break;
  }
  return {
    success: true,
    value: {
      type: "best",
      round: best,
      ended: best.score.length === 0
        ? []
        : best.open.map((kind) => ({ kind, rounds })),
    },
  };
}

/** The best movement of a step. */
interface IBest<Round> {
  readonly type: "best";
  readonly round: Round;

  /** Kinds of which something is still open. */
  readonly ended: readonly IRound.IEnded[];
}

function isRetimed<Round extends object>(
  value: Round | IRetimed,
): value is IRetimed {
  return "type" in value && value.type === "again";
}
