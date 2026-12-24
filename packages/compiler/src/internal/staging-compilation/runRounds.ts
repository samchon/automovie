import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { IPasses } from "./IPasses";
import type { IRetimed } from "./IRetimed";
import type { IRound } from "./IRound";
import { compareScores } from "./compareScores";

/** How often each kind may ask for a round of one step at one set of seconds. */
const MOST: Readonly<Record<IRound.Kind, number>> = {
  momentum: 2,
  clearance: 2,
  load: 1,
};

/**
 * Work a movement out again until nothing is missed or nothing further would mend it, and keep
 * the best one.
 *
 * Each round begins at the best movement so far and is asked with everything that any round has
 * found. One that does not make the movement better is not taken, but what it has found stays in
 * the lists. So a repair that breaks something stronger is tried once more with both
 * conditions, in place of taking turns with it.
 *
 * All kinds that have found something share one round, because each moves what the others read.
 *
 * It ends, because a round is started only while a kind that is open has a round left, and
 * every start takes one from each open kind.
 *
 * @template Lists What the rounds have found together.
 * @template Round What a round has made.
 * @param props.play Works the movement out from the best one, or from its begin when there is
 *   none. A round that asks for other seconds ends the work.
 * @param props.tell Told what is wrong with a later round that found no movement.
 */
export function runRounds<Lists, Round extends IRound<Lists>>(props: {
  readonly lists: Lists;
  readonly play: (
    best: Round | null,
    lists: Lists,
  ) => IAutoMovieStagingResult<Round | IRetimed>;
  readonly tell: IPasses["tell"];
}): IAutoMovieStagingResult<IBest<Round> | IRetimed> {
  const counts: Map<IRound.Kind, number> = new Map();
  const isLeft = (kind: IRound.Kind): boolean => (counts.get(kind) ??
    0) <
    MOST[kind];
  let { lists } = props;
  let best: Round | null = null;
  for (;;) {
    const played: IAutoMovieStagingResult<Round | IRetimed> = props.play(
      best,
      lists,
    );
    if (!played.success) {
      if (best === null) return played;
      played.errors.forEach((finding) => props.tell(finding));
      return settled(best, []);
    }
    if (isRetimed(played.value)) return { success: true, value: played.value };
    const round: Round = played.value;
    ({ lists } = round);
    const isTaken: boolean = best === null ||
      compareScores(round.score, best.score) < 0;
    const kept: Round = best === null || isTaken ? round : best;
    best = kept;
    // Without something new a round from the same best movement would give the same again.
    if (kept.score.length === 0 || (!isTaken &&
      round.grown.length === 0))
      return settled(kept, []);
    const open: readonly IRound.Kind[] = [
      ...new Set([...kept.open, ...round.grown]),
    ];
    if (!open.some(isLeft))
      return settled(kept, open.map((kind) => ({ kind, rounds: counts.get(kind) ?? 0 })));
    for (const kind of open)
      counts.set(kind, Math.min(MOST[kind], (counts.get(kind) ?? 0) + 1));
  }
}

/** The best movement of a step. */
interface IBest<Round> {
  readonly type: "best";
  readonly round: Round;

  /** Kinds that could not go on although something of them was still open. */
  readonly ended: readonly IRound.IEnded[];
}

function settled<Round>(
  round: Round,
  ended: readonly IRound.IEnded[],
): IAutoMovieStagingResult<IBest<Round>> {
  return { success: true, value: { type: "best", round, ended } };
}

function isRetimed<Round extends object>(
  value: Round | IRetimed,
): value is IRetimed {
  return "type" in value && value.type === "again";
}
