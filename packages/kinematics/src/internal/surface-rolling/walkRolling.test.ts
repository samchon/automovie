import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { acceptStaged } from "../test/acceptStaged";
import { drawWheel } from "../test/drawWheel";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { walkRolling } from "./walkRolling";

const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({
  rig: drawWheel({ kind: "cylinder", radius: 0.25 }),
}));
const begin = Float64Array.of(0, 0, 0, 0, 0, 0, 1, 0);

test("a straight rolling step uses two rate readings and keeps both sides of a break", () => {
  for (const seconds of [1, 2]) {
    let moves = 0;
    let looks = 0;
    const middle = seconds / 2;
    const walked = walkRolling({
      rig, begin, cuts: [0, middle, seconds], slow: 0, ready: true,
      look: (second, side) => {
        ++looks;
        const sign = second < middle || (second === middle && side === "left") ? 1 : -1;
        return {
          root: TRIAL_ORIGIN, stated: TRIAL_ORIGIN, reach: 0.25, values: Float64Array.of(0), headings: [],
          move: () => {
            ++moves;
            return Float64Array.of(0, 0, 0, 0, 0, 0, 0, sign * 6 * second * second);
          },
        };
      },
    });
    assert.ok(typeof walked !== "string");
    const steps = 30 * seconds;
    assert.equal(moves, 2 * steps);
    assert.equal(looks, 2 * steps + 2);
    assert.deepEqual(walked.stretches.map((one) => one.length), [steps / 2 + 1, steps / 2 + 1]);
    const at = 2 * middle * middle * middle;
    assert.ok(Math.abs(walked.stretches[0]!.at(-1)!.added[0]! - at) < 1e-10);
    assert.ok(Math.abs(walked.state[7]! - (2 * at - 2 * seconds * seconds * seconds)) < 1e-10);
  }
});

test("an aligned wheel needs no turn at entry and a missing later reading stops the walk", () => {
  for (const aligned of [true, false]) {
    let entries = 0;
    const answer = walkRolling({
      rig, begin, cuts: [0, 1], slow: 0, ready: true,
      look: (second, _side, state) => {
        if (second > 0) return "missing surface";
        ++entries;
        return {
          root: TRIAL_ORIGIN, stated: TRIAL_ORIGIN, reach: 0.25, values: Float64Array.of(0),
          headings: [{ coordinate: 0, trail: 0, speed: 1, angle: state[7]!, way: aligned ? 0 : 0.25, change: Float64Array.of(1) }],
          move: () => new Float64Array(8),
        };
      },
    });
    assert.equal(answer, "missing surface");
    assert.equal(entries, aligned ? 1 : 2);
    assert.equal(begin[7], 0);
  }
});
