import { AutoMovieGeometryMotionSampling as Sampling } from "@automovie/geometry";

/**
 * Prepare the share of a movement that an impact may open at a speed.
 *
 * Every ramp is the quintic of least jerk (Flash and Hogan 1985). An impact
 * gives the first one its speed at once, so it adds the quintic that starts with
 * the unit slope and has no place, speed or acceleration at the end.
 *
 * @param props.speed The share per second at the start, zero from rest.
 * @returns The share, one between `full` and `release`, with its rate.
 */
export function prepareRecoil({ start, full, release, end, speed }: {
  start: number; full: number; release: number; end: number; speed: number;
}): (second: number, left: boolean) => { value: number; rate: number } {
  const jerk = Sampling.prepareMinimumJerk();
  return (second, left) => {
    if (second < start || second > end || (second === start && left) || (second === end && !left)) return { value: 0, rate: 0 };
    if (second < full || (second === full && left)) {
      const span: number = full - start;
      const u: number = (second - start) / span;
      return {
        value: jerk.share(u) + speed * span * u * (1 + u * u * (-6 + u * (8 - 3 * u))),
        rate: jerk.rate(u) / span + speed * (1 + u * u * (-18 + u * (32 - 15 * u))),
      };
    }
    if (second < release || (second === release && left)) return { value: 1, rate: 0 };
    const u: number = (second - release) / (end - release);
    return { value: 1 - jerk.share(u), rate: -jerk.rate(u) / (end - release) };
  };
}
