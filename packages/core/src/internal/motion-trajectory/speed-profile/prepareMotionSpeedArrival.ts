import type { IAutoMovieSpeedProfile } from "@automovie/interface";

/**
 * A reader of the second a distance inside a phase is reached.
 */
export function prepareMotionSpeedArrival(
  phase: IAutoMovieSpeedProfile.IPhase,
): (distance: number) => number {
  if (phase.to === phase.from) return (): number => phase.start;
  if (phase.anchor === "end") {
    const rate: number = -phase.acceleration;
    const twice: number = 2 * rate;
    const square: number = phase.speed * phase.speed;
    return phase.speed === 0
      ? (distance: number): number =>
          phase.end - Math.sqrt((2 * (phase.to - distance)) / rate)
      : (distance: number): number => {
          const left: number = phase.to - distance;
          return (
            phase.end -
            (2 * left) / (phase.speed + Math.sqrt(square + twice * left))
          );
        };
  }
  if (phase.acceleration === 0)
    return (distance: number): number =>
      phase.start + (distance - phase.from) / phase.speed;
  if (phase.speed === 0)
    return (distance: number): number =>
      phase.start +
      Math.sqrt((2 * (distance - phase.from)) / phase.acceleration);
  const square: number = phase.speed * phase.speed;
  const twice: number = 2 * phase.acceleration;
  return (distance: number): number => {
    const into: number = distance - phase.from;
    return (
      phase.start +
      (2 * into) /
        (phase.speed + Math.sqrt(Math.max(0, square + twice * into)))
    );
  };
}
