import type {
  IAutoMovieRig,
  IAutoMovieStagedMotion,
  IAutoMovieTolerance,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsTieCarrying } from "./AutoMovieKinematicsTieCarrying";

describe("AutoMovieKinematicsTieCarrying", (): void => {
  test("carry, valuesAt, and missesOf track slack/ratchet ties, curves, and per-unit allowances across unrelated rigs and scales", (): void => {
    for (const scale of [0.05, 10]) {
      // Unrelated rig with a hinged ratchet/backlash coupling and a linear slide.
      const rig: IAutoMovieRig = {
        type: "rig",
        id: `gearbox-${scale}`,
        links: [
          { id: "frame", mass: null, solids: [] },
          { id: "shaft", mass: null, solids: [] },
          { id: "pawl", mass: null, solids: [] },
          { id: "carriage", mass: null, solids: [] },
        ],
        joints: [
          {
            id: "drive",
            parent: "frame",
            child: "shaft",
            frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            motion: {
              type: "axes",
              axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -180, most: 180 }, rest: 0 }],
            },
          },
          {
            id: "output",
            parent: "frame",
            child: "pawl",
            frame: { position: { x: scale, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            motion: {
              type: "axes",
              axes: [{ id: "turn", motion: "turn", direction: { x: 0, y: 0, z: 1 }, range: { least: -180, most: 180 }, rest: 0 }],
            },
          },
          {
            id: "rail",
            parent: "frame",
            child: "carriage",
            frame: { position: { x: 0, y: scale, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            motion: {
              type: "axes",
              axes: [{ id: "slide", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: 0, most: 5 * scale }, rest: 0 }],
            },
          },
        ],
        couplings: [{
          type: "table",
          id: "slack-gear",
          leader: { of: "drive", axis: "turn" },
          follower: { of: "output", axis: "turn" },
          rows: [{ leader: -180, follower: -180 }, { leader: 180, follower: 180 }],
          oneWay: { toward: "greater", pitch: 5 },
        }],
      };
      const resolved = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig }));
      const tolerance: IAutoMovieTolerance = { distance: 1e-3 * scale, angle: 0.2, time: 1e-3 };

      // missesOf returns positive per-coordinate allowance in each coordinate's unit (degrees for hinges, metres for slide).
      const misses = AutoMovieKinematicsTieCarrying.missesOf(resolved, tolerance);
      assert.equal(misses.length, 3);
      assert.ok(misses[0]! > 0 && misses[1]! > 0 && misses[2]! > 0);
      assert.ok(Math.abs(misses[2]! - tolerance.distance) <= 1e-12 * scale);

      // carry advances coupling slack memory from initial null state through forward and reverse steps.
      const state0 = AutoMovieKinematicsTieCarrying.carry({ rig: resolved }, null, Float64Array.of(0, 0, 0), tolerance);
      assert.equal(state0.length, 1);
      const state1 = AutoMovieKinematicsTieCarrying.carry({ rig: resolved }, state0, Float64Array.of(20, 15, scale), tolerance);
      assert.equal(state1.length, 1);
      const state2 = AutoMovieKinematicsTieCarrying.carry({ rig: resolved }, state1, Float64Array.of(12, 15, scale), tolerance);
      assert.equal(state2.length, 1);
      // The follower is now 3 degrees ahead. Crossing the first 5-degree tooth
      // and then backing up must retain that tooth, never the earlier one.
      const passed = AutoMovieKinematicsTieCarrying.carry({ rig: resolved }, state2, Float64Array.of(9, 15, scale), tolerance);
      const backed = AutoMovieKinematicsTieCarrying.carry({ rig: resolved }, passed, Float64Array.of(10, 15, scale), tolerance);
      assert.deepEqual([state0, state1, state2, passed, backed].map(([state]) => state),
        [0, 0, 0, 5, 5].map((caught) => ({ engaged: true, at: 0, caught })));

      // valuesAt reads coordinate curves and still fallback values from both sides.
      const motion: Pick<IAutoMovieStagedMotion, "bodies" | "curves"> = {
        curves: [{
          kind: "scalar",
          width: 1,
          times: Float64Array.of(0, 2),
          coefficients: Float64Array.of(0, 10, 0, 0),
        }],
        bodies: [{
          id: "gearbox",
          rig: resolved,
          exists: [{ start: 0, end: 2 }],
          placements: [],
          coordinates: Int32Array.of(0, -1, -1),
          still: Float64Array.of(0, 7, 2 * scale),
          loose: [],
          opened: [],
        }],
      };
      const atMid = AutoMovieKinematicsTieCarrying.valuesAt(motion, 0, 1, "right");
      assert.ok(Math.abs(atMid[0]! - 10) < 1e-9);
      assert.ok(Math.abs(atMid[1]! - 7) < 1e-9);
      assert.ok(Math.abs(atMid[2]! - 2 * scale) < 1e-9 * scale);
      const split = { ...motion, curves: [{
        ...motion.curves[0]!, times: Float64Array.of(0, 1, 2),
        coefficients: Float64Array.of(0, 10, 0, 0, 16, -4, 0, 0),
      }] };
      assert.deepEqual(AutoMovieKinematicsTieCarrying.valuesAt(split, 0, 1, "left"), atMid);
      assert.deepEqual(AutoMovieKinematicsTieCarrying.valuesAt(split, 0, 1, "right"), Float64Array.of(16, 7, 2 * scale));

      // Still coordinates never read motion.curves, and uncoupled rigs skip values reads in carry.
      let unusedCurveReads = 0;
      const guardedCurves = [
        motion.curves[0]!,
        {
          ...motion.curves[0]!,
          get coefficients() {
            ++unusedCurveReads;
            return motion.curves[0]!.coefficients;
          },
        },
      ];
      const sampled = AutoMovieKinematicsTieCarrying.valuesAt({ ...motion, curves: guardedCurves }, 0, 1, "right");
      assert.equal(unusedCurveReads, 0);
      assert.deepEqual(sampled, atMid);

      const uncoupled = acceptStaged(AutoMovieKinematicsRigAdmission.admit({
        rig: { ...rig, id: `plain-${scale}`, couplings: [] },
      }));
      let valueReads = 0;
      const watchedValues = new Proxy(Float64Array.of(0, 0, 0), {
        get(target, prop) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) ++valueReads;
          const v = Reflect.get(target, prop, target);
          return typeof v === "function" ? v.bind(target) : v;
        },
      });
      assert.deepEqual(AutoMovieKinematicsTieCarrying.carry({ rig: uncoupled }, null, watchedValues, tolerance), []);
      assert.equal(valueReads, 0);

      // Edit and restore parity for missesOf, carry, and valuesAt.
      const missesEdited = AutoMovieKinematicsTieCarrying.missesOf(resolved, { ...tolerance, distance: tolerance.distance * 2 });
      const missesRestored = AutoMovieKinematicsTieCarrying.missesOf(resolved, tolerance);
      assert.notDeepEqual(missesEdited, misses);
      assert.deepEqual(missesRestored, misses);
    }
  });
});
