import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieArchetypeRobotArm as RobotArm } from "../../../models/architecture/interior/AutoMovieArchetypeRobotArm";
import { AutoMovieArchetypeTap as Tap } from "../../../models/architecture/interior/AutoMovieArchetypeTap";
import { readPart } from "./readPart";

test("rejects a misspelling offered as proof of a range limit", () => {
  readPart(Tap.part(), (tap) => {
    tap.refuses({ lever: 91 });
    assert.throws(() => tap.refuses({ levre: 91 }), /levre/);
    assert.throws(() => tap.refuses({ lever: 45 }), /lever/);
  });
});

test("rejects a follower command offered as proof of a range limit", () => {
  readPart(RobotArm.part(), (arm) => {
    arm.refuses({ leftFinger: 0.046 });
    assert.throws(() => arm.refuses({ rightFinger: 0.01 }), /rightFinger/);
  });
});

test("rejects a missing base port as proof that a legal value is refused", () => {
  const part = Tap.part();
  const { base: _base, ...ports } = part.ports!;
  readPart({ ...part, ports }, (tap) => {
    assert.throws(() => tap.refuses({ lift: 10 }), /lift/);
    tap.refuses({ lift: 26 });
  });
});

test("rejects an invalid starting pose as proof of a lock", () => {
  readPart(Tap.part(), (tap) => {
    assert.throws(() => tap.locks({ lift: 26 }, { lift: 10 }), /lift.*outside/);
  });
});
