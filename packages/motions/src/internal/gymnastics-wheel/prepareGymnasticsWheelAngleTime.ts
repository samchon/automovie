import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/** Read elapsed seconds at an angle along the prepared minimum-jerk turn. */
export function prepareGymnasticsWheelAngleTime(
  until: number,
  duration: number,
): (angle: number) => number {
  const { share } = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (angle: number): number => {
    // The ends are exact: minimum-jerk progress is flat at both, so a
    // bisection lands short of them, and a window that ends with the roll
    // must end at the action's own last instant for what follows to read it.
    if (angle <= 0) return 0;
    if (angle >= until) return duration;
    let low: number = 0;
    let high: number = 1;
    for (let i: number = 0; i < 30; i++) {
      const middle: number = (low + high) / 2;
      if (until * share(middle) < angle) low = middle;
      else high = middle;
    }
    return ((low + high) / 2) * duration;
  };
}
