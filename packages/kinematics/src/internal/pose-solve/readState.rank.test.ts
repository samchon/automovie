import assert from "node:assert/strict";
import { test } from "vitest";

import { askPose } from "../test/askPose";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { onBody } from "../test/trial/onBody";
import { wishFrame } from "../test/wishFrame";
import { readState } from "./readState";
import { stateProblem } from "./stateProblem";

test("each rank is read once and the first matching bucket receives every wish", () => {
  for (const n of [32, 64]) {
    const stated = stateBodies({
      bodies: [{ rig: drawChain("arm", [{ length: 1 }]), fixed: true }],
      statements: Array.from({ length: n }, (_, i) => wishFrame({
        id: `mark${i}`, of: onBody("arm", "tip"), rank: i, hold: { y: 1 },
      })),
    });
    const problem = stateProblem(askPose(stated));
    const first = problem.ranks.findIndex(({ phase }) => phase === 1);
    let reads = 0;
    const ranks = [...problem.ranks, problem.ranks[first]!].map(({ phase, rank }) => ({
      phase, get rank() { ++reads; return rank; },
    }));
    const state = readState({ ...problem, ranks }, stated.pose);
    assert.equal(reads, ranks.length);
    assert.equal(state.rows[first]!.length, 1);
    assert.equal(state.rows.at(-1)!.length, 0);
    assert.equal(state.rows.flat().length, n);
  }
});
