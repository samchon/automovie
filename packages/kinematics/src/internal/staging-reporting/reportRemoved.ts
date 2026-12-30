import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import type { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import { frameSlots } from "../frame-adding/frameSlots";
import { numberFrames } from "../frame-reading/numberFrames";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import type { IAddedFrame } from "./IAddedFrame";
import type { ITaken } from "./ITaken";
import { askedTime } from "./askedTime";
import { takenFrames } from "./takenFrames";
import { takenValues } from "./takenValues";

/**
 * Find for every addition of a staging which part of it the corrections and the stops took away.
 *
 * What each addition brought is handed on as it was laid. On a coordinate the corrections and the
 * end of its range are read against it, and draws on the same coordinate bear their share of them.
 * On a frame it is what the frame lacks of the place to which the additions led it. The most that
 * was taken is divided by the greatest size and not by the size at that second, so a small
 * correction where a wave passes 0 is a small share.
 *
 * @returns The answers by number of the statement.
 */
export function reportRemoved(
  context: IMeasureContext,
  { added, unstopped = [], wanted = [] }: Pick<
    AutoMovieKinematicsStagingReporting.IProps, "added" | "unstopped" | "wanted"
  >,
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

  const present = new Set<number>();
  const greatest = new Map<number, number>();
  const keep = ({ addition, size, taken }: ITaken): void => {
    if (size > 0)
      greatest.set(addition, Math.max(greatest.get(addition) ?? 0, taken / size));
  };
  const curves = new Map<string, AutoMovieKinematicsMotionAddition.IPart[]>();
  for (const part of added.parts) {
    present.add(part.statement);
    const key = `${part.body} ${part.coordinate}`;
    const list = curves.get(key);
    if (list) list.push(part);
    else curves.set(key, [part]);
  }
  const { time } = staging.staging.tolerance;
  const asked = new Map(unstopped.map(({ body, coordinate, curve }) => [`${body} ${coordinate}`, curve]));
  for (const [key, parts] of curves)
    for (const one of takenValues(motion, laid, parts, time, asked.get(key))) keep(one);

  const goals = new Map<string, AutoMovieKinematicsBaseChecking.IWanted[]>();
  for (const one of wanted) {
    const key = `${one.statement} ${one.target}`;
    const list = goals.get(key);
    if (list) list.push(one);
    else goals.set(key, [one]);
  }
  const numberOf = numberFrames();
  const groups = new Map<number, IAddedFrame[]>();
  const slots = new Map<number, ReturnType<typeof frameSlots>>();
  const times = new Map(numbers.map((number) =>
    [number, askedTime(context, staging.statements[number]!)] as const));
  for (const one of added.frames) {
    const { addition, target } = one;
    const time = times.get(addition);
    if (time === undefined || typeof time === "string") continue;
    const { statement, frames } = staging.statements[addition]!;
    if (statement.type !== "addition" || statement.on[target]?.type !== "frame")
      continue;
    present.add(addition);
    let slot = slots.get(addition);
    if (!slot) slots.set(addition, slot = frameSlots(statement.on));
    const index = slot(target);
    const frame = frames[index]!;
    const key = numberOf(frame);
    const part: IAddedFrame = {
      ...one,
      frame,
      seen: frames[index + 1]!,
      interval: time.interval,
      wanted: goals.get(`${addition} ${target}`) ?? [],
    };
    const group = groups.get(key);
    if (group) group.push(part);
    else groups.set(key, [part]);
  }
  for (const group of groups.values())
    for (const one of takenFrames(context, group)) {
      if ("missing" in one) open(one.addition, one.missing);
      else keep(one);
    }
  for (const number of numbers) {
    if (typeof times.get(number) !== "string" && !present.has(number))
      open(number, "curve of this addition");
    if (!answers.has(number))
      answers.set(number, { removed: greatest.get(number) ?? 0, missing: null });
  }
  return answers;
}

/** What is known of the share of an addition that was taken away. */
interface IRemoved {
  /** The greatest share, from 0 to 1, or `null` when it could not be found. */
  readonly removed: number | null;

  /** What is missing for it, or `null`. */
  readonly missing: string | null;
}
