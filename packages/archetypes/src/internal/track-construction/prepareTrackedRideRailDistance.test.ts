import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareTrackedRideRailDistance } from "./prepareTrackedRideRailDistance";

// Ten metres in two seconds, a two-second dwell, then ten more in one second.
const RAIL = prepareTrackedRideRailDistance([
  { time: 0, distance: 0 },
  { time: 2, distance: 10 },
  { time: 4, distance: 10 },
  { time: 5, distance: 20 },
]);

test("returns each key's distance at its time and interpolates linearly between keys", (): void => {
  for (const [time, distance] of [
    [0, 0],
    [1, 5],
    [2, 10],
    [3, 10],
    [4, 10],
    [4.5, 15],
    [5, 20],
  ] satisfies [number, number][])
    assert.equal(RAIL(time), distance, `${time} s`);
});

test("holds the first distance before the schedule and the last after it", (): void => {
  assert.equal(RAIL(-1), 0);
  assert.equal(RAIL(9), 20);
});
