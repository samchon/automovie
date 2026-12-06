import type { IAutoMovieMotionHumanEffector, IAutoMovieMotionSlot } from "@automovie/interface";

import { roleOf } from "./roleOf";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

test("names the slot role each bearing part plays", () => {
  const rows: readonly [IAutoMovieMotionHumanEffector, IAutoMovieMotionSlot.Role][] = [
    [{ type: "hand", side: "left" }, "grip"],
    [{ type: "foot", side: "right" }, "foot"],
    [{ type: "pelvis" }, "seat"],
    [{ type: "back" }, "back"],
    [{ type: "knee", side: "left" }, "knee"],
    [{ type: "shin", side: "left" }, "lean"],
    [{ type: "elbow", side: "right" }, "lean"],
    [{ type: "forearm", side: "right" }, "lean"],
    [{ type: "head" }, "lean"],
    [{ type: "chest" }, "lean"],
    [{ type: "held", prop: "cane" }, "lean"],
    [{ type: "worn", prop: "shield" }, "lean"],
  ];
  for (const [effector, role] of rows) assert.equal(roleOf(effector), role, effector.type);
});
