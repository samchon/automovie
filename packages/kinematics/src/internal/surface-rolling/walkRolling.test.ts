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

test("walkRolling merges a smooth source split within unit-separated tolerances and splits on real jumps or mustSplit", (): void => {
  const smooth = { distance: 1e-6, angle: 1e-6, speed: 1e-3, spin: 1e-3, coordinate: 1e-3 };
  const runCase = (opts: {
    readonly posJump: number;
    readonly rateJump: number;
    readonly forceSplit: boolean;
  }) =>
    walkRolling({
      rig,
      begin,
      cuts: [0, 0.5, 1],
      slow: 0,
      ready: true,
      mustSplit: opts.forceSplit ? new Set([0.5]) : new Set(),
      isEntrySmooth: () => true,
      smooth,
      look: (second, side) => {
        const after = second > 0.5 || (second === 0.5 && side === "right");
        return {
          root: {
            position: { x: after ? opts.posJump : 0, y: 0, z: 0 },
            rotation: TRIAL_ORIGIN.rotation,
          },
          stated: TRIAL_ORIGIN,
          reach: 0.25,
          values: Float64Array.of(0),
          headings: [],
          move: () => Float64Array.of(0, 0, 0, 0, 0, 0, 0, 1 + (after ? opts.rateJump : 0)),
        };
      },
    });

  // Tiny rounding within unit-separated tolerances merges into one continuous stretch.
  const merged = runCase({ posJump: 5e-7, rateJump: 5e-4, forceSplit: false });
  assert.ok(typeof merged !== "string");
  assert.equal(merged.stretches.length, 1);

  // Real position jump above distance tolerance splits into two stretches.
  const posSplit = runCase({ posJump: 1e-4, rateJump: 0, forceSplit: false });
  assert.ok(typeof posSplit !== "string");
  assert.equal(posSplit.stretches.length, 2);

  // Real rate jump above coordinate rate tolerance splits into two stretches.
  const rateSplit = runCase({ posJump: 0, rateJump: 0.05, forceSplit: false });
  assert.ok(typeof rateSplit !== "string");
  assert.equal(rateSplit.stretches.length, 2);

  // Explicit mustSplit always splits even when smooth.
  const forced = runCase({ posJump: 0, rateJump: 0, forceSplit: true });
  assert.ok(typeof forced !== "string");
  assert.equal(forced.stretches.length, 2);
});
