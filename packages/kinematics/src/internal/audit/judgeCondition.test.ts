import type { IAutoMovieRigidTransform } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { judgeCondition } from "./judgeCondition";

const frame: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
};

test("facing reads positive X as left of positive Z and refuses an absent target", () => {
  const condition = {
    type: "facing", from: 0, to: 1, body: { type: "world", transform: frame },
    toward: { type: "world", transform: { ...frame, position: { x: 1, y: 0, z: 0 } } },
    aim: 90, half: 1,
  } as const;
  const result = judgeCondition(null, [], condition);
  assert.ok(result.success);
  assert.deepEqual(result.value.holds, [{ from: 0, to: 1 }]);
  const miss = judgeCondition(null, [], { ...condition, aim: 0 });
  assert.ok(miss.success);
  assert.equal(miss.value.breaches[0]!.measured, 90);
  assert.ok(!judgeCondition(null, [], { ...condition, toward: { type: "root", entity: "missing" } }).success);
});
