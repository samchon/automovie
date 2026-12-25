import type { IAutoMovieMotionInterval } from "@automovie/interface";

/**
 * Go through some spans from left to right and halve each one as long as it is asked.
 *
 * A span takes what is known of the one before it, so a turn that is followed never jumps.
 *
 * @param first What is known before the first span, or `null`.
 * @param enclose Bounds a span as it is.
 * @param look Tells whether to halve a span, to go on behind it, or to stop.
 */
export function walkMisses<Part>(
  spans: readonly IAutoMovieMotionInterval[],
  first: Part | null,
  enclose: (start: number, end: number, before: Part | null) => Part,
  look: (
    part: Part,
    interval: IAutoMovieMotionInterval,
  ) => "halve" | "go" | "stop",
): void {
  let before: Part | null = first;
  const visit = ({ start, end }: IAutoMovieMotionInterval): boolean => {
    const part: Part = enclose(start, end, before);
    const next = look(part, { start, end });
    if (next === "stop") return true;
    const middle: number = start + (end - start) / 2;
    if (next === "halve" && middle > start && middle < end)
      return visit({ start, end: middle }) ||
      visit({ start: middle, end });
    before = part;
    return false;
  };
  spans.some(visit);
}
