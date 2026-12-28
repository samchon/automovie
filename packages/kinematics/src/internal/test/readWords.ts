import { watchHost } from "./watchHost";

/**
 * Run an act and list the numbers whose binary64 words it read, in order.
 *
 * The exponential, sine and cosine of `@automovie/geometry` read the words of their
 * argument, so an act that evaluates one of them once more is seen here. `readWords.test.ts`
 * states how many words each of them reads.
 */
export function readWords<Answer>(
  act: () => Answer,
): readWords.IRead<Answer> {
  const { value, calls } = watchHost(DataView.prototype, "setFloat64", act);
  return { value, words: calls.map(([, number]) => number as number) };
}

export namespace readWords {
  /** What an act answered and which numbers it took apart. */
  export interface IRead<Answer> {
    /** What the act returned. */
    readonly value: Answer;

    /** The numbers whose words were read. */
    readonly words: readonly number[];
  }
}
