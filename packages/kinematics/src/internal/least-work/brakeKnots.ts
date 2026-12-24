import type { ICurveKnot } from "./ICurveKnot";

/**
 * Bring a movement to rest as fast as its limits allow, along the way on which it goes.
 *
 * Without a limit of the change it brakes evenly in one cubic. With one the braking grows
 * and falls by it, with an even part between where the greatest braking is reached.
 */
export function brakeKnots(
  { second, value, rate }: ICurveKnot,
  { speed, braking, jerk }: IBraking,
): readonly ICurveKnot[] {
  // Seconds in which the braking grows to its greatest size, and those for which it stays.
  const full: number = jerk === Infinity ? 0 : braking / jerk;
  const grows: number = Math.min(full, Math.sqrt(speed / jerk));
  const stays: number = grows < full ? 0 : speed / braking - grows;
  const knots: ICurveKnot[] = [{ second, value, rate }];
  let [left, gone, brakes]: [number, number, number] = [
    speed,
    0,
    full === 0 ? braking : 0,
  ];
  for (
    const [seconds, change] of
    [
      [grows, jerk],
      [stays, 0],
      [grows, -jerk],
    ] as const
  ) {
    if (seconds <= SHORTEST * (grows + stays)) continue;
    gone += seconds * (left - seconds * (brakes / 2 + (seconds * change) / 6));
    left -= seconds * (brakes + (seconds * change) / 2);
    brakes += seconds * change;
    const before: ICurveKnot = knots.at(-1)!;
    knots.push({
      second: before.second + seconds,
      value: value.map(
        (one: number, c: number): number => one + (gone * rate[c]!) / speed,
      ),
      rate: rate.map((one: number): number => (one * left) / speed),
    });
  }
  const end: ICurveKnot = knots.at(-1)!;
  return [...knots.slice(0, -1), { ...end, rate: rate.map((): number => 0) }];
}

/** How a movement may brake, in its own unit per second. */
interface IBraking {
  /** Its speed at the begin. */
  readonly speed: number;

  /** Per second squared. */
  readonly braking: number;

  /** Per second cubed, or infinity. */
  readonly jerk: number;
}

/** Share of the time below which a part is the rounding of its two neighbours. */
const SHORTEST: number = 1e-12;
