import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import { readXpbdSupportImpulse } from "./readXpbdSupportImpulse";

describe("readXpbdSupportImpulse", () => {
  type Row = Pick<AutoMovieEngineXpbdArticulation.IRow, "moment" | "direction" | "point">;

  test("reads a moment row as a pure angular impulse", () => {
    const row = { moment: true, direction: { x: 1, y: 2, z: 3 }, point: { x: 9, y: 9, z: 9 } } as Row;
    assert.deepEqual(readXpbdSupportImpulse(row), [1, 2, 3, 0, 0, 0]);
  });

  test("reads a force row as its moment about the origin over the force", () => {
    const row = { moment: false, direction: { x: 0, y: 2, z: 0 }, point: { x: 1, y: 0, z: 0 } } as Row;
    assert.deepEqual(readXpbdSupportImpulse(row), [0, 0, 2, 0, 2, 0]);
  });
});
