import type { IAutoMovieStagingResult } from "@automovie/interface";

import { sameInput } from "../span-recalling/sameInput";

/**
 * Prove the prefix one answer at a time. Equal answers in equal passes give
 * the same order after each stable sort by second. Only the first question
 * retains the initial targets. Later questions share the proof so far.
 *
 * A missing record, different pass or changed answer breaks the proof for
 * the rest of the request, including passes with a single new target.
 * The tokens belong to the two histories of this request alone.
 */
export function trackAnswers<Value>(
  targets: readonly Value[],
  history: readonly ({ readonly inputs: unknown; readonly value: Value | null } | null)[] | undefined,
  first: number,
) {
  let same = true;
  let index = 0;
  return (
    solve: (key: IKey<Value>) => IAutoMovieStagingResult<Value | null>,
    pass: number = 0,
  ) => {
    const previous = same ? history?.[first + index] : undefined;
    const key = previous?.inputs as IKey<Value> | undefined;
    same = key !== undefined && key.index === index && key.pass === pass &&
      (index > 0 || sameInput(key.initial, targets));
    const answer = solve({
      index,
      pass,
      initial: index === 0 ? targets : null,
      prefix: same ? key!.prefix : Symbol(),
    });
    same = same && answer.success && sameInput(previous!.value, answer.value);
    ++index;
    return answer;
  };
}

/** The answers already read by a question in one pass. */
interface IKey<Value> {
  readonly index: number;
  readonly pass: number;
  readonly initial: readonly Value[] | null;
  readonly prefix: symbol;
}
