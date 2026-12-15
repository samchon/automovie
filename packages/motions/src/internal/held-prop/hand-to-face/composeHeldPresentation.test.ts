import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanArmCarry,
  IAutoMovieMotionHumanArmTrajectory,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { placeHumanActionResult } from "../../action-preparation/placeHumanActionResult";
import { readPreparedHumanPlan } from "../../action-preparation/readPreparedHumanPlan";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { composeMotionHumanAction } from "../../phase-clock/composeMotionHumanAction";
import { linearMotionClock } from "../../test/motions/synthetic/linearMotionClock";
import { syntheticHumanPlan } from "../../test/motions/synthetic/syntheticHumanPlan";
import { composeHeldPresentation } from "./composeHeldPresentation";

test.each(["fixed", "tracked", "reach", "rule", "parameter", "support"] as const)(
  "a %s presentation keeps the admitted trajectory and its diagnostics",
  (mode): void => {
    const base = syntheticHumanPlan({ duration: 1 });
    const clock = linearMotionClock(1, [{ name: "contact", time: 0.5 }]);
    const carry: IAutoMovieMotionHumanArmCarry.ICarry = {
      get body(): IAutoMovieMotionHumanArmCarry.ICarry["body"] {
        return assert.fail("the composer must delegate arm geometry to the trajectory stage");
      },
      side: "left", start: 0, end: 1,
      span: { start: 0, ready: 0.25, relax: 0.75, end: 1 },
      rest: { upper: [0, 0, 0], lower: [0, 0, 0], hand: [0, 0, 0] },
      tracked: mode === "tracked",
      goal: () => ({ point: { x: 0, y: 1, z: 0 }, bend: { x: 0, y: 0, z: -1 } }),
      weight: () => 1,
    };
    const error: IAutoMovieMotionError = toHumanMotionError({
      kind: mode === "parameter" || mode === "reach" ? mode : "rule",
      axis: "support", value: 1, reason: "support refused", fix: "change the grip",
    });
    function warning(axis: string): IAutoMovieMotionError {
      return { ...error, severity: "warning", axis };
    }
    let solves: number = 0;
    let binds: number = 0;
    let fits: number = 0;
    let placements: number = 0;
    let leadPlacements: number = 0;
    const lead: IAutoMovieMotionHumanPrimitive = {
      start: 0, end: 1, channels: ["leftArm"],
      write: () => assert.fail("the raw lead must never play"),
      ready: () => assert.fail("placement must use the bound writer"),
      armPlan: {
        carry, member: 0, group: { nextMember: () => 1 },
        stage: {
          solve: (_, members) => {
            assert.equal(members.length, 1);
            assert.equal(members[0], carry);
            const turn: number = ++solves;
            const play: IAutoMovieMotionHumanArmTrajectory.Played = (t) => ({
              ...carry.rest, lower: [20 * turn * t, 0, 0], digits: {},
            });
            return { success: true, value: [play], warnings: [warning(`solve${turn}`)] };
          },
          bind: (play) => {
            ++binds;
            const bound: IAutoMovieMotionHumanPrimitive = {
              start: 0, end: 1, channels: ["leftArm"],
              write: (posture, t) => ({
                ...posture, joints: { ...posture.joints, leftLowerArm: play(t).lower },
              }),
            };
            if (mode === "support")
              bound.ready = () => {
                ++leadPlacements;
                return { success: true, value: bound, warnings: [warning("leadPlaced")] };
              };
            return bound;
          },
        },
      },
    };
    const retry: boolean = mode === "rule" || mode === "reach";
    const support: IAutoMovieMotionHumanPrimitive = {
      start: 0, end: 1, channels: ["rightArm"],
      write: (posture) => posture,
      ready: (before) => {
        ++placements;
        assert.equal(before(0.5).joints.leftLowerArm?.[0], 10 * solves);
        const warnings = [warning(`placement${placements}`)];
        return placements === 1 && (retry || mode === "parameter")
          ? { success: false, value: null, errors: [error], warnings }
          : { success: true, value: support, warnings };
      },
    };
    const result = composeHeldPresentation(
      { base, clock, primitives: [lead] }, "left", [warning("entry")],
      (admitted) => {
        ++fits;
        assert.deepEqual(admitted.events, clock.events());
        assert.equal(admitted.posture(0.5).joints.leftLowerArm?.[0], 10);
        const warnings = [warning("support")];
        return mode === "support"
          ? { success: false, value: null, errors: [error], warnings }
          : { success: true, value: [support], warnings };
      },
      (primitives, warnings) => {
        const combined = composeMotionHumanAction({ base, clock, primitives });
        assert.ok(combined.success);
        warnings.push(...(combined.warnings ?? []));
        // Verification appends its findings before placement can refuse.
        warnings.push(warning(`verify${placements + 1}`));
        return withContactWarnings(readPreparedHumanPlan(combined.value), { warnings });
      },
    );
    const expected: number = retry || mode === "tracked" ? 2 : 1;
    assert.equal(fits, 1);
    assert.equal(placements, mode === "support" ? 0 : retry ? 2 : 1);
    assert.deepEqual(result.warnings?.map(({ axis }) => axis), [
      "entry", "solve1", "support",
      ...(expected === 2 ? ["solve2"] : []),
      ...(mode === "support" ? [] : retry ? ["verify2", "placement2"] : ["verify1", "placement1"]),
    ]);
    if (mode === "parameter" || mode === "support") {
      assert.ok(!result.success);
      assert.deepEqual(result.errors, [error]);
      assert.deepEqual(result.value?.events, []);
      if (mode === "support") {
        const placed = placeHumanActionResult(result, { settled: true });
        assert.equal(leadPlacements, 1);
        assert.ok(!placed.success && placed.value !== null);
        assert.deepEqual(placed.errors, [error]);
        assert.deepEqual(placed.warnings?.map(({ axis }) => axis), [
          "entry", "solve1", "support", "leadPlaced",
        ]);
        assert.deepEqual(placed.value.events, []);
        assert.equal(placed.value.posture(0.5).joints.leftLowerArm?.[0], 10);
      }
    } else {
      assert.ok(result.success);
      for (const t of [0.75, 0.25, 0.75])
        assert.equal(result.value.posture(t).joints.leftLowerArm?.[0], 20 * expected * t);
    }
    assert.equal(solves, expected);
    assert.equal(binds, expected);
  },
);
