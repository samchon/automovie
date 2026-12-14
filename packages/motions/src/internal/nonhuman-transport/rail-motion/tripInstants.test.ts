import assert from "node:assert/strict";
import { test } from "vitest";


import { tripInstants } from "./tripInstants";

test("names the departure and the arrival at their seconds", () => {
  assert.deepEqual(tripInstants(2, 7.5), [
    { name: "depart", time: 2 },
    { name: "arrive", time: 7.5 },
  ]);
});
