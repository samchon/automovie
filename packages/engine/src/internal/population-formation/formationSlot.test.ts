import type { IAutoMovieFormationDesign } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { formationSlot } from "./formationSlot";

// Two files 2 m apart about the anchor: slot 0 stands 1 m left of it, slot 1 1 m right.
const FORMATION: IAutoMovieFormationDesign = {
  id: "unit",
  model: "soldier",
  count: 2,
  layout: { kind: "line", files: 2, ranks: 1, spacing: { lateral: 2, depth: 1 } },
  anchor: { x: 10, y: 2, z: 0 },
  facingDeg: 0,
  seed: 1,
  capabilities: [],
  heroOverrides: [{ slot: 1, actor: "captain" }],
};

describe("formationSlot", () => {
  test("records an anonymous slot at its rest position", () => {
    const slot = formationSlot(FORMATION, 0);
    assert.equal(slot.slot, 0);
    assert.equal(slot.node, "formation:unit:slot:000000");
    assert.equal(slot.actor, null);
    assert.equal(slot.model, "soldier");
    assert.deepEqual(slot.position, { x: 9, y: 2, z: 0 });
  });

  test("hands a hero-overridden slot to its actor", () => {
    const slot = formationSlot(FORMATION, 1);
    assert.equal(slot.node, "captain");
    assert.equal(slot.actor, "captain");
    assert.deepEqual(slot.position, { x: 11, y: 2, z: 0 });
  });

  test("refuses a slot outside the formation", () => {
    assert.throws(() => formationSlot(FORMATION, 2), RangeError);
  });
});
