import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import { admitQuadrupedLocomotionArchetype } from "./admitQuadrupedLocomotionArchetype";

const WALK: AutoMovieArchetypeQuadrupedGait.IGait = {
  rows: [{ speed: 1, stride: 1, deviation: 0, stance: 0.6 }],
  phases: { leftFore: 0, rightFore: 0.5, leftHind: 0.75, rightHind: 0.25 },
  bob: 0,
  nod: { range: 0, timing: "support" },
  fold: { fore: 0, hind: 0 },
  lift: { fore: 0, hind: 0 },
};

const TROT: AutoMovieArchetypeQuadrupedGait.IGait = {
  ...WALK,
  rows: [{ speed: 2, stride: 0.8, deviation: 0, stance: 0.3 }],
  phases: { leftFore: 0, rightFore: 0.5, leftHind: 0.5, rightHind: 0 },
  change: { type: "speed", speed: 1.5 },
};

const BACK: AutoMovieArchetypeQuadrupedGait.IGait = {
  ...WALK,
  phases: { leftFore: 0, rightFore: 0.5, leftHind: 0.5, rightHind: 0 },
};

const TABLE: AutoMovieArchetypeQuadrupedGait.ITable = {
  limbs: AutoMovieArchetypeQuadrupedGait.LIMBS,
  order: ["walk", "trot"],
  explicit: ["reinBack"],
  backward: "reinBack",
  gaits: { walk: WALK, trot: TROT, reinBack: BACK },
  reference: 1,
  hysteresis: 0.1,
  follow: { fore: 0.5, hind: 0.25 },
};

describe("admitQuadrupedLocomotionArchetype", (): void => {
  test("copies an admissible table without sharing the caller's rows or phases", (): void => {
    const admitted: AutoMovieArchetypeQuadrupedGait.ITable =
      admitQuadrupedLocomotionArchetype(TABLE);
    assert.deepEqual(admitted, TABLE);
    assert.notEqual(admitted.gaits.walk?.rows, WALK.rows);
    assert.notEqual(admitted.gaits.trot?.phases, TROT.phases);
  });

  test("refuses each malformed table on the axis of its fault", (): void => {
    for (const [label, table, axis] of [
      ["no ordered gait", { ...TABLE, order: [], gaits: { reinBack: BACK } }, "table.order"],
      ["a zero reference", { ...TABLE, reference: 0 }, "table.reference"],
      ["a negative hysteresis", { ...TABLE, hysteresis: -0.1 }, "table.hysteresis"],
      ["a follow above one", { ...TABLE, follow: { fore: 1.5, hind: 0 } }, "table.follow.fore"],
      ["limbs out of order", { ...TABLE, limbs: [...TABLE.limbs].reverse() }, "table.limbs"],
      ["a gait in both lists", { ...TABLE, explicit: ["walk", "reinBack"] }, "table.explicit"],
      ["an ordered gait without a table", { ...TABLE, gaits: { walk: WALK, reinBack: BACK } }, "table.gaits.trot"],
      ["a stride not starting at the left fore", { ...TABLE, gaits: { ...TABLE.gaits, walk: { ...WALK, phases: { ...WALK.phases, leftFore: 0.25 } } } }, "table.gaits.walk.phases.leftFore"],
      ["a phase of one", { ...TABLE, gaits: { ...TABLE.gaits, walk: { ...WALK, phases: { ...WALK.phases, rightHind: 1 } } } }, "table.gaits.walk.phases.rightHind"],
      ["an explicit gait with a change rule", { ...TABLE, gaits: { ...TABLE.gaits, reinBack: TROT } }, "table.gaits.reinBack.change"],
      ["a gait listed nowhere", { ...TABLE, gaits: { ...TABLE.gaits, gallop: TROT } }, "table.gaits"],
      ["an ordered backward gait", { ...TABLE, backward: "walk" }, "table.backward"],
    ] as const)
      assert.throws(
        (): AutoMovieArchetypeQuadrupedGait.ITable => admitQuadrupedLocomotionArchetype(table),
        (error: unknown): boolean =>
          error instanceof AutoMovieArchetypeRefusal && error.axis === axis,
        label,
      );
  });
});
