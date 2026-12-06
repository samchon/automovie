import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { positiveBuildingMetres } from "./positiveBuildingMetres";

test("returns a positive metre value unchanged", (): void => {
  assert.equal(positiveBuildingMetres(2.75, "room.width"), 2.75);
  assert.equal(positiveBuildingMetres(Number.MIN_VALUE, "room.width"), Number.MIN_VALUE);
});

test("refuses zero and negative metres at the named path", (): void => {
  assert.throws(() => positiveBuildingMetres(0, "room.width"), /^Error: room\.width must be positive$/);
  assert.throws(() => positiveBuildingMetres(-1, "level.depth"), /^Error: level\.depth must be positive$/);
});
