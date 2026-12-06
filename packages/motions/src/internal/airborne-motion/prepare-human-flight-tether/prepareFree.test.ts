import { AutoMovieEngineGravity } from "@automovie/engine";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareFree } from "./prepareFree";

const G: number = AutoMovieEngineGravity.STANDARD;

test("extends a slack cord by free fall from its state", () => {
  const read = prepareFree({ extension: 0.5, speed: 2 });
  const at = read(0.5);
  assert.ok(Math.abs(at.extension - (0.5 + 1 + G / 8)) <= 1e-12);
  assert.ok(Math.abs(at.speed - (2 + G / 2)) <= 1e-12);
  // Energy: v² − v₀² = 2g·Δx.
  assert.ok(Math.abs(at.speed ** 2 - 4 - 2 * G * (at.extension - 0.5)) <= 1e-9);
  assert.deepEqual(read(0), { extension: 0.5, speed: 2 });
});
