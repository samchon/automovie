import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeRobotArm } from "../../../models/architecture/interior/AutoMovieArchetypeRobotArm";
import { AutoMovieArchetypeTap } from "../../../models/architecture/interior/AutoMovieArchetypeTap";
import { assertMissingControls } from "./assertMissingControls";
import { openPartFixture } from "./openPartFixture";
import { readPart } from "./readPart";

for (const count of [8, 16]) {
  test(`matches ${count} missing controls in one pass without formatting successful checks`, () => {
    const controls = Array.from({ length: count }, (_, i) => `missing${i}`);
    const fixture = openPartFixture({ tap: AutoMovieArchetypeTap.part() });
    try {
      const result = fixture.compiler.parts.prepare("tap", { ports: [], controls });
      assert.ok(!result.success);
      assert.equal(result.errors.length, count);
      let reads = 0;
      let prints = 0;
      const reports = result.errors.map((error) => {
        assert.ok(error.domain === "compiler");
        return error;
      });
      const errors = reports.map((error) => ({
        ...error,
        get value() {
          ++reads;
          return error.value;
        },
        toJSON() {
          ++prints;
          return error;
        },
      })).reverse();
      assertMissingControls(controls, errors);
      assert.deepEqual({ reads, prints }, { reads: count, prints: 0 });
      const repeated = controls.map(() => "missing0");
      const same = errors.map((error) => ({ ...error, value: "missing0" }));
      assertMissingControls(repeated, same);
      assert.throws(() => assertMissingControls(repeated, [...same.slice(1), same[1]!]), /missing0/);
      assert.throws(() => assertMissingControls(controls, reports.map((error) => ({
        ...error, producer: "model.reader",
      }))), /missing0/);
    } finally {
      fixture.close();
    }
  });

  test(`rejects ${count} follower drives without formatting admitted-state messages`, () => {
    let prints = 0;
    const states = Array.from({ length: count }, (_, i) =>
      Object.defineProperty({ rightFinger: 0.001 * (i + 1) }, "toJSON", {
        value: () => ++prints,
      }));
    readPart(AutoMovieArchetypeRobotArm.part(), (arm) => arm.rejectsDrive(...states));
    assert.equal(prints, 0);
  });
}

test("rejects a misspelling offered as proof of a range limit", () => {
  readPart(AutoMovieArchetypeTap.part(), (tap) => {
    tap.refuses({ lever: 91 });
    assert.throws(() => tap.refuses({ levre: 91 }), /levre/);
    assert.throws(() => tap.refuses({ lever: 45 }), /lever/);
  });
});

test("rejects a follower command offered as proof of a range limit", () => {
  readPart(AutoMovieArchetypeRobotArm.part(), (arm) => {
    arm.refuses({ leftFinger: 0.046 });
    assert.throws(() => arm.refuses({ rightFinger: 0.01 }), /rightFinger/);
  });
});

test("rejects a missing base port as proof that a legal value is refused", () => {
  const part = AutoMovieArchetypeTap.part();
  const { base: _base, ...ports } = part.ports!;
  readPart({ ...part, ports }, (tap) => {
    assert.throws(() => tap.refuses({ lift: 10 }), /lift/);
    tap.refuses({ lift: 26 });
  });
});

test("rejects an invalid starting pose as proof of a lock", () => {
  readPart(AutoMovieArchetypeTap.part(), (tap) => {
    assert.throws(() => tap.locks({ lift: 26 }, { lift: 10 }), /lift.*outside/);
  });
});
