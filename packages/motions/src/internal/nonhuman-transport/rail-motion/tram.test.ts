import assert from "node:assert/strict";
import { describe, test } from "vitest";


import { RailTripFixture } from "../../test/motions/entity/internal/RailTripFixture";
import { tram } from "./tram";

describe("tram", () => {
  const { CARS, LINE, RUN } = RailTripFixture;

  test("runs its one car back between the stops with the station cues", () => {
    const back = tram({ path: LINE, run: { ...RUN, from: 10, to: 4 }, car: CARS[0]! });
    assert.ok(back.success);
    const { value } = back;
    assert.equal(value.entity.id, "head");
    assert.deepEqual(value.instants, [
      { name: "depart", time: 2 },
      { name: "arrive", time: value.end },
    ]);
    assert.ok(Math.abs(value.pose(1).root.position.z - 9) <= 1e-9);
    assert.ok(Math.abs(value.pose(value.end + 1).root.position.z - 3) <= 1e-9);
  });
});
