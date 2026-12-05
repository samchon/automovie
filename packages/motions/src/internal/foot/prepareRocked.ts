import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";

/**
 * A rock's angle at a second: risen to its peak, held, and fallen flat again.
 */
export function prepareRocked(
  sign: number,
  angle: number,
  stops: { start: number; peak: number; fall: number; end: number },
): (t: number) => number {
  // A span of no length refuses where it is read, not before.
  const span: (from: number, to: number) => (value: number) => number = (
    from: number,
    to: number,
  ): ((value: number) => number) =>
    from === to
      ? (value: number): number =>
          AutoMovieMotionHumanPhases.prepareProgress({ from, to })(value)
      : AutoMovieMotionHumanPhases.prepareProgress({ from, to });
  const rise: (value: number) => number = span(stops.start, stops.peak);
  const fall: (value: number) => number = span(stops.fall, stops.end);
  return (t: number): number =>
    sign *
    angle *
    (t < stops.peak
      ? rise(t)
      : t < stops.fall || stops.fall === stops.end
        ? 1
        : 1 - fall(t));
}
