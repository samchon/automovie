import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { formationSlotRecord } from "./formationSlotRecord";

const FORMATION = { id: "guard", model: "soldier", facingDeg: 30, seed: 5 };

describe("formationSlotRecord", () => {
  test("names an anonymous slot by its zero-padded index and a hero by its actor", () => {
    const position = { x: 1, y: 0, z: 2 };
    const anonymous = formationSlotRecord(FORMATION, 42, { actor: null, position });
    assert.equal(anonymous.node, "formation:guard:slot:000042");
    assert.equal(anonymous.actor, null);
    assert.equal(anonymous.model, "soldier");
    assert.equal(anonymous.facingDeg, 30);
    assert.equal(anonymous.position, position);
    const hero = formationSlotRecord(FORMATION, 42, { actor: "captain", position });
    assert.equal(hero.node, "captain");
    assert.equal(hero.actor, "captain");
  });

  test("draws a phase in [0, 1) that depends on the slot alone", () => {
    const position = { x: 0, y: 0, z: 0 };
    const phases: number[] = [0, 1, 2, 3].map(
      (slot: number): number =>
        formationSlotRecord(FORMATION, slot, { actor: null, position }).motionPhase,
    );
    for (const phase of phases) assert.ok(phase >= 0 && phase < 1);
    assert.equal(new Set(phases).size, 4);
    assert.equal(
      formationSlotRecord(FORMATION, 2, { actor: "x", position }).motionPhase,
      phases[2],
    );
  });
});
