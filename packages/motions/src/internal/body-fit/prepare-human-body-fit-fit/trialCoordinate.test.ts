import assert from "node:assert/strict";
import { test } from "vitest";

import { trialCoordinate } from "./trialCoordinate";

test("only a solver-generated joint angle that vanishes in radians keeps its zero key", () => {
  const wrist = { kind: "angle", bone: "leftHand", axis: 0 } as const;
  for (const sign of [-1, 1]) {
    // The first positive binary64 degree value with a nonzero radian
    // conversion lies just past half a least subnormal radian.
    const first = sign * Math.ceil(90 / Math.PI) * Number.MIN_VALUE;
    const below = first - sign * Number.MIN_VALUE;
    assert.equal(first * (Math.PI / 180), sign * Number.MIN_VALUE);
    assert.equal(trialCoordinate(wrist, 0, 0, first), first);
    assert.equal(trialCoordinate(wrist, 0, 0, below), 0);
    assert.equal(trialCoordinate(wrist, below, 0, below), below);
    assert.equal(trialCoordinate(wrist, 0, below, below), below);
    assert.equal(trialCoordinate({ kind: "place", axis: "y" }, 0, 0, below), below);
    assert.equal(trialCoordinate({ kind: "heading", axis: "yaw" }, 0, 0, below), below);
  }
});
