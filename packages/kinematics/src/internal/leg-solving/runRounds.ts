import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { IPasses } from "./IPasses";
import type { IRetimed } from "./IRetimed";
import type { IRound } from "./IRound";
import { compareScores } from "./compareScores";

/**
 * Work a movement out, and again as long as that makes it better, and keep the best one.
 *
 * Each repair begins at the movement before it and knows everything that this one has shown. All
 * that is missed counts together, so a repair that breaks something stronger is not taken and ends
 * the work. What is still open then is told. So it is where a repair gained something else alone and nothing of
 * any kind for which it was made, because the next one would ask the same again. A movement that shows that the work has to begin in another
 * way is no repair and counts none.
 *
 * @template Round What one time of work has made.
 * @param props.play Works the movement out from the best one, or from its begin when there is
 *   none. A round that asks for other seconds ends the work. Of one whose score is no better than that of the best
 *   one, nothing but the score is read.
 * @param props.tell Told what is wrong with a repair that found no movement.
 * @param props.debit Charged for every renewal and attempt before it is played. A refusal throws.
 */
export function runRounds<Round extends IRound>(props: {
  readonly play: (
    best: Round | null,
  ) => IAutoMovieStagingResult<Round | IRetimed>;
  readonly tell: IPasses["tell"];
  readonly debit?: IPasses["debit"];
}): IAutoMovieStagingResult<IBest<Round> | IRetimed> {
  props.debit?.("attempts");
  const first: IAutoMovieStagingResult<Round | IRetimed> = props.play(null);
  if (!first.success) return first;
  if (isRetimed(first.value)) return { success: true, value: first.value };
  let best: Round = first.value;
  let rounds: number = 0;
  let renewals = 0;
  let selected = 1;
  let reason: IRound.IAttempts["reason"] = "limit";
  // A refused charge ends the play before the next calculation begins. It
  // then tells which attempt was complete and which kinds stayed open there.
  const unresolved = (): string =>
    `${best.open.map(({ kind }) => kind).join(" and ")} after attempt ${selected}`;
  while (rounds < REPAIRS && best.score.length > 0 && best.open.length > 0) {
    if (best.isRenewed === true) {
      props.debit?.("renewals", 1, unresolved);
      ++renewals;
    } else ++rounds;
    props.debit?.("attempts", 1, unresolved);
    const next: IAutoMovieStagingResult<Round | IRetimed> = props.play(best);
    if (!next.success) {
      next.errors.forEach((finding) => props.tell(finding));
      reason = "failed";
      break;
    }
    if (isRetimed(next.value)) return { success: true, value: next.value };
    const order = compareScores(next.value.score, best.score);
    if (order >= 0) {
      reason = order === 0 ? "tie" : "worse";
      break;
    }
    const before: Round = best;
    best = next.value;
    selected = 1 + rounds + renewals;
    const isNearer: boolean = best.open.some(({ kind, misses }) => {
      const known: IRound.IOpen | undefined = before.open.find(
        (one) => one.kind === kind,
      );
      return known === undefined || compareScores(misses, known.misses) < 0;
    });
    if (!isNearer && best.isRenewed !== true && before.isRenewed !== true) {
      reason = "no-progress";
      break;
    }
  }
  const termination: IRound.IEnded["termination"] = reason === "limit" ? "exhausted" : "stalled";
  const last = 1 + rounds + renewals;
  const attempts: IRound.IAttempts = {
    selected,
    renewals,
    reason,
    ...(selected !== last && { rejected: last }),
  };
  return {
    success: true,
    value: {
      type: "best",
      round: best,
      ended: best.score.length === 0
        ? []
        : best.open.map(({ kind }) => ({
            kind,
            rounds,
            termination,
            attempts,
          })),
    },
  };
}

/**
 * How often the movement of one step is worked out again at one set of seconds. ASSUMED: each time costs
 * as much as the first one, and what is still open is told.
 */
const REPAIRS: number = 2;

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
