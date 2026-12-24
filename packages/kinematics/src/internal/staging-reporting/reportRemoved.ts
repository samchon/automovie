import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import type { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { StatementWalk } from "../motion-measuring/StatementWalk";
import { sameValue } from "../motion-measuring/sameValue";
import type { IAddedFrame } from "./IAddedFrame";
import type { ITaken } from "./ITaken";
import { askedTime } from "./askedTime";
import { takenFrames } from "./takenFrames";
import { takenValues } from "./takenValues";

/**
 * Find for every addition of a staging which part of it the corrections took away.
 *
 * What each addition brought is handed on as it was laid. On a coordinate the corrections are
 * read against it, and draws on the same coordinate bear their share of them. On a frame it is
 * what the frame lacks of the place to which the additions led it. The most that was taken is
 * divided by the greatest size and not by the size at that second, so a small correction where a
 * wave passes 0 is a small share.
 *
 * @returns The answers by number of the statement.
 */
export function reportRemoved(
  context: IMeasureContext,
  { added, wanted = [] }: Pick<AutoMovieKinematicsStagingReporting.IProps, "added" | "wanted">,
): ReadonlyMap<number, IRemoved> {
  const { laid, motion, staging } = context;
  const answers: Map<number, IRemoved> = new Map();
  const numbers: readonly number[] = staging.statements.flatMap(
    ({ statement }, number) => (statement.type === "addition" ? [number] : []),
  );
  const open = (number: number, missing: string): void => {
    if (!answers.has(number)) answers.set(number, { removed: null, missing });
  };
  if (laid === null || added === undefined) {
    for (const number of numbers)
      open(number, laid === null ? "motion before the corrections" : "what the additions brought");
    return answers;
  }

  // One that lasts at no second of the motion has nothing that could be taken, and one that was left out has no curve.
  for (const number of numbers)
    if (
      typeof askedTime(context, staging.statements[number]!) !== "string" &&
      !added.parts.some(({ statement }) => statement === number) && !added.frames.some((
        { addition },
      ) => addition === number)
    ) open(number, "curve of this addition");

  const curves: Map<string, IPart[]> = new Map();
  for (const part of added.parts) {
    const key: string = `${part.body} ${part.coordinate}`;
    curves.set(key, [...(curves.get(key) ?? []), part]);
  }
  const taken: ITaken[] = [...curves.values()].flatMap((parts) =>
    takenValues(motion, laid, parts),
  );

  const groups: IAddedFrame[][] = [];
  for (
    const one of
    added.frames.flatMap((frame) =>
      nameFrame(staging.statements[frame.addition]!, frame),
    )
  ) {
    const same: IAddedFrame[] | undefined = groups.find(([first]) =>
      sameValue(first!.frame, one.frame),
    );
    if (same) same.push(one);
    else groups.push([one]);
  }
  for (const parts of groups) {
    const during: IAutoMovieMotionInterval | null = joinIntervals(
      context,
      parts,
    );
    if (during === null) continue;
    const place: AutoMovieKinematicsBaseChecking.IWanted | undefined = wanted.find(
      ({ statement, target }) =>
        parts.some((one) => one.addition === statement && one.target === target),
    );
    const found: readonly ITaken[] | string = place === undefined
      ? "place to which the additions led this frame"
      : takenFrames(context, place, parts, during);
    if (typeof found !== "string") taken.push(...found);
    else for (const { addition } of parts) open(addition, found);
  }
  for (const number of numbers)
    if (!answers.has(number))
      answers.set(number, {
        removed: taken.reduce((most, one) => (one.addition === number && one.size > 0 ? Math.max(most, one.taken / one.size) : most), 0),
        missing: null,
      });
  return answers;
}

type IPart = AutoMovieKinematicsMotionAddition.IPart;

/** What is known of the share of an addition that was taken away. */
interface IRemoved {
  /** The greatest share, from 0 to 1, or `null` when it could not be found. */
  readonly removed: number | null;

  /** What is missing for it, or `null`. */
  readonly missing: string | null;
}

/** The frame that an addition moves and the one in whose axes it is stated. */
function nameFrame(
  resolved: IAutoMovieResolvedStatement,
  { addition, target, move, turn }: AutoMovieKinematicsMotionAddition.IFrame,
): readonly IAddedFrame[] {
  if (resolved.statement.type !== "addition") return [];
  const walk: StatementWalk = new StatementWalk(resolved);
  for (const [number, { type }] of resolved.statement.on.entries()) {
    if (type !== "frame") continue;
    const [frame, seen] = [walk.frame(), walk.frame()];
    if (number === target)
      return [{ addition, target, frame, seen, move, turn }];
  }
  return [];
}

/** From the first begin to the last end of some additions, or `null` when none of them happens. */
function joinIntervals(
  context: IMeasureContext,
  parts: readonly IAddedFrame[],
): IAutoMovieMotionInterval | null {
  const times: readonly IAutoMovieMotionInterval[] = parts.flatMap(
    ({ addition }) => {
      const time = askedTime(context, context.staging.statements[addition]!);
      return typeof time === "string" ? [] : [time.interval];
    },
  );
  if (times.length === 0) return null;
  return {
    start: Math.min(...times.map(({ start }) => start)),
    end: Math.max(...times.map(({ end }) => end)),
  };
}
