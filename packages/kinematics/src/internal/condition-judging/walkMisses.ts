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
  const stack: number[] = [];
  for (let index: number = spans.length - 1; index >= 0; --index) {
    const span: IAutoMovieMotionInterval = spans[index]!;
    stack.push(span.start, span.end);
  }
  while (stack.length > 0) {
    const end: number = stack.pop()!;
    const start: number = stack.pop()!;
    const part: Part = enclose(start, end, before);
    const next = look(part, { start, end });
    if (next === "stop") return;
    const middle: number = start + (end - start) / 2;
    if (next === "halve" && middle > start && middle < end) {
      stack.push(middle, end, start, middle);
      continue;
    }
    before = part;
  }
}
