import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeRobotArm } from "./AutoMovieArchetypeRobotArm";

test("turns the hand of a robot arm about each of its axes", (): void =>
  readPart(AutoMovieArchetypeRobotArm.part(), (arm) => {
    assert.ok(Math.abs(arm.weigh().mass - 65) <= 1e-9);
    // The elbow is 1.05 m up, the wrist 0.55 m before it and the fingertips 0.22 m below that.
    arm.stands("grip", [0, 0.83, 0.55], [0, -1, 0]);
    arm.shifts("grip", { waist: 90 }, [0.55, 0, -0.55]);
    arm.shifts("grip", { shoulder: 90 }, [0, -0.93, -0.17]);
    arm.shifts("grip", { elbow: 90 }, [0, -0.33, -0.77]);
    arm.shifts("grip", { wrist: 90 }, [0, 0.22, -0.22]);
    arm.shifts("grip", { roll: 180 }, [0, 0, 0]);
    const [still, rolled] = [arm.port("grip").along, arm.port("grip", { roll: 180 }).along];
    assertTriple(rolled, [-still[0], -still[1], -still[2]], "rolled half a turn");
  }));

test("stops every axis of a robot arm at the way its maker states", (): void =>
  readPart(AutoMovieArchetypeRobotArm.part(), (arm) => {
    for (const [axis, way] of [
      ["waist", 170],
      ["shoulder", 100],
      ["elbow", 130],
      ["wrist", 110],
      ["roll", 180],
    ] as const) {
      for (const sign of [-1, 1]) arm.port("grip", { [axis]: sign * way });
      arm.refuses({ [axis]: way + 0.1 }, { [axis]: -way - 0.1 });
    }
  }));

test("closes both fingers of a robot arm together", (): void =>
  readPart(AutoMovieArchetypeRobotArm.part(), (arm) => {
    for (const way of [0, 0.02, 0.045])
      assert.ok(Math.abs(arm.follows("rightFinger", "leftFinger", way) - way) <= 1e-12);
    arm.refuses({ leftFinger: 0.0451 }, { leftFinger: -0.001 });
    arm.rejectsDrive({ rightFinger: 0.01 });
  }));

test("refuses a robot arm with fingers of no length", (): void =>
  refusePart(AutoMovieArchetypeRobotArm.part({ fingerLength: 0 }), /positive/));

test("robot finger length binds through an enclosing draw without a second root", () => {
  const arm = AutoMovieArchetypeRobotArm.part({ fingerLength: { dimension: "reach" } });
  assert.deepEqual(arm.bindings?.fingerLength, { dimension: "reach" });
  for (const reach of [0.08, 0.1, 0.08]) {
    const wrapped = AutoMovieArchetypePart.assemble({
      base: "arm",
      draw: { family: "workcell", units: { reach: "m" }, fixed: { reach } },
      uses: { arm: AutoMovieArchetypePart.use(arm) },
      joins: {},
      ports: { grip: AutoMovieArchetypePart.ref("arm", "grip") },
    });
    readPart(wrapped, (part) => {
      part.stands("grip", [0, 0.91 - reach, 0.55], [0, -1, 0]);
      assert.ok(Math.abs(part.weigh().mass - 65) < 1e-9);
    });
  }
});
