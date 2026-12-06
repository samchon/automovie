import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { WALK_STATION_TICK } from "./WALK_STATION_TICK";
import { walkStationCadencedTravel } from "./walkStationCadencedTravel";

test("interpolates the way's ratio between ticks and holds it whole from the last tick", () => {
  const travel: (t: number) => number = walkStationCadencedTravel([0, 0.5, 1]);
  assert.equal(travel(-1), 0);
  assert.equal(travel(0), 0);
  assert.equal(travel(WALK_STATION_TICK / 2), 0.25);
  assert.equal(travel(WALK_STATION_TICK), 0.5);
  assert.ok(Math.abs(travel(1.5 * WALK_STATION_TICK) - 0.75) <= 1e-12);
  assert.equal(travel(2 * WALK_STATION_TICK), 1);
  assert.equal(travel(1), 1);
});
