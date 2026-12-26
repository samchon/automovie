import assert from "node:assert/strict";
import { test } from "vitest";

import { rescaleLoftStation } from "./rescaleLoftStation";

const SOLID = { places: [0.5, 1, 3] };

test("a station between two sketches lies as far between their places, and comes back", () => {
  for (const [station, place] of [[0, 0.5], [0.5, 0.75], [1, 1], [1.25, 1.5], [2, 3]] as const) {
    assert.equal(rescaleLoftStation(SOLID, station, false), place);
    assert.equal(rescaleLoftStation(SOLID, place, true), station);
  }
});

test("the tips keep their distance of one sketch, and a loft without places counts its sketches", () => {
  assert.equal(rescaleLoftStation(SOLID, -1, false), -0.5);
  assert.equal(rescaleLoftStation(SOLID, -0.5, true), -1);
  assert.equal(rescaleLoftStation(SOLID, 3, false), 4);
  assert.equal(rescaleLoftStation(SOLID, 4, true), 3);
  assert.equal(rescaleLoftStation({}, 1.7, false), 1.7);
});
