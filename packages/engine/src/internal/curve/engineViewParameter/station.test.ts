import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { at } from "./at";
import { station } from "./station";

describe("station", () => {
  test("is the identity without a map", () => {
    assert.equal(station(undefined, 2.5), 2.5);
  });

  test("inverts the root map", () => {
    assert.equal(station({ type: "root", pole: 1, end: "bottom" }, 2), 5);
    assert.equal(station({ type: "root", pole: 1, end: "top" }, -3), -8);
  });

  test("inverts the angle map from either end", () => {
    const angle = { type: "angle" as const, bottom: 0, top: 4 };
    assert.equal(station(angle, 0), 0);
    assert.equal(station(angle, Math.PI), 4);
    assert.ok(Math.abs(station(angle, Math.PI / 2) - 2) < 1e-15);
  });

  test("round-trips at", () => {
    const angle = { type: "angle" as const, bottom: -1, top: 3 };
    for (const s of [-1, -0.25, 0.7, 2.9, 3])
      assert.ok(Math.abs(station(angle, at(angle, s)) - s) < 1e-14);
    const root = { type: "root" as const, pole: 2, end: "top" as const };
    for (const s of [2, 1, -7]) assert.ok(Math.abs(station(root, at(root, s)) - s) < 1e-14);
  });
});
