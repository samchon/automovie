import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";

/**
 * How far a driver goes until what it drives at a ratio is at its stop. The driven one never
 * goes past the stop by a rounding.
 */
export function driverLimit(stop: number, ratio: number): number {
  if (stop === 0) return 0;
  // A correctly rounded quotient is at most one adjacent value beyond the stop.
  // Check the same binary64 multiplication that will move the follower.
  let driver: number = stop / ratio;
  // Own inverse ratio division can overflow binary64.
  if (Math.abs(driver) === Infinity)
    throw new RangeError("Unrepresentable inverse transmission stop");
  if (Math.abs(driver * ratio) > Math.abs(stop))
    driver = adjacentFloat64(driver, driver < 0);
  if (driver === 0)
    throw new RangeError("Unrepresentable inverse transmission stop");
  return driver;
}
