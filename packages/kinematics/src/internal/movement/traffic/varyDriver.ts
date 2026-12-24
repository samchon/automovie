import type {
  IAutoMovieRandom,
  IAutoMovieMotionSpacingDriven as Traffic,
} from "@automovie/interface";

/** Vary each authored driver figure independently in its own seeded stream. */
export function varyDriver(
  driver: Traffic.IDriver,
  random: IAutoMovieRandom,
  spread: number,
): Traffic.IDriver {
  const factor = (i: number): number => 1 +
    spread * (random.uint32(i) / 0x80000000 -
    1);
  return {
    headway: driver.headway * factor(0),
    gap: driver.gap * factor(1),
    acceleration: driver.acceleration * factor(2),
    braking: driver.braking * factor(3),
    politeness: Math.min(1, driver.politeness * factor(4)),
    threshold: driver.threshold * factor(5),
    safe: driver.safe * factor(6),
    change: driver.change * factor(7),
  };
}
