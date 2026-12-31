import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { IContent } from "./IContent";
import { problemValue } from "./problemValue";

/** Write exact values in the span's local frame, preserving the sign of zero. */
export function createContent(
  reach: number,
  interval: IAutoMovieMotionInterval,
): IContent {
  const { start, end } = interval;
  const duration: number = end - start;
  const words: string[] = [problemValue(reach)];
  let timed: boolean = false;
  function add(...values: readonly (string | number | boolean | null)[]): void {
    for (const value of values) words.push(problemValue(value));
  }
  function write(part: (content: IContent) => void): string {
    const content: IContent = createContent(reach, interval);
    part(content);
    return content.read();
  }
  return {
    text: add,
    lengths: (...values) => add("length", ...values),
    ratios: (...values) => add("ratio", ...values),
    values: (unit, ...values) => add(unit, ...values),
    second: (second) => {
      const share: number = (second - start) / duration;
      // A rounded fraction may stand for two adjacent instants. Accept
      // the local clock only when it recovers the original second exactly.
      if (duration > 0 && Object.is(start + share * duration, second))
        add("time", share);
      else add("absolute", start, end, second);
    },
    place: ({ x, y, z }) => add("place", x, y, z),
    attitude: ({ x, y, z, w }) => add("attitude", x, y, z, w),
    sorted: (parts) => {
      words.push(`[${parts.map(write).sort().join(";")}]`);
    },
    least: (ways) => {
      let best: string | undefined;
      for (const way of ways) {
        const value: string = write(way);
        if (best === undefined || value < best) best = value;
      }
      words.push(`[${best ?? ""}]`);
    },
    lasts: () => { timed = true; },
    read: () => timed
      ? `${words.join(" ")} lasts ${problemValue(duration)}`
      : words.join(" "),
  };
}
