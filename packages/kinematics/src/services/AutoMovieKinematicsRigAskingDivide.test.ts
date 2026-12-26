import type { IAutoMovieRig } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { acceptStaged } from "../internal/test/acceptStaged";
import { AutoMovieKinematicsRigAdmission } from "./AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsRigAsking } from "./AutoMovieKinematicsRigAsking";

describe("AutoMovieKinematicsRigAsking.divide", (): void => {
  test("divides totals by stated shares, comfort optimum, range clamps, equal split, and over-range excess across unrelated rigs and scales", (): void => {
    // 1. Multi-hinge rig with comfort curves and distinct ranges.
    const hingeRig: IAutoMovieRig = {
      type: "rig",
      id: "two-hinge",
      links: [
        { id: "base", mass: null, solids: [] },
        { id: "a", mass: null, solids: [] },
        { id: "b", mass: null, solids: [] },
      ],
      joints: [
        {
          id: "j1",
          parent: "base",
          child: "a",
          frame: { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          motion: {
            type: "axes",
            axes: [{
              id: "turn",
              motion: "turn",
              direction: { x: 0, y: 0, z: 1 },
              range: { least: -30, most: 30 },
              rest: 0,
              comfort: { type: "square", below: 4, above: 4 },
            }],
          },
        },
        {
          id: "j2",
          parent: "a",
          child: "b",
          frame: { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          motion: {
            type: "axes",
            axes: [{
              id: "turn",
              motion: "turn",
              direction: { x: 0, y: 0, z: 1 },
              range: { least: -60, most: 60 },
              rest: 0,
              comfort: { type: "square", below: 1, above: 1 },
            }],
          },
        },
      ],
    };
    const resolvedHinge = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: hingeRig }));
    // Explicit shares override comfort.
    const byShares = AutoMovieKinematicsRigAsking.divide({
      rig: resolvedHinge,
      use: { coordinates: Int32Array.of(0, 1), shares: Float64Array.of(0.25, 0.75) },
      total: 40,
    });
    assert.ok(Math.abs(byShares[0]! - 10) < 1e-9);
    assert.ok(Math.abs(byShares[1]! - 30) < 1e-9);

    // Without shares, comfort water-filling puts 4x more angle on cheaper j2 (cost 1 vs 4 -> 1:4 split: 9 and 36).
    const byComfort = AutoMovieKinematicsRigAsking.divide({
      rig: resolvedHinge,
      use: { coordinates: Int32Array.of(0, 1), shares: null },
      total: 45,
    });
    assert.ok(Math.abs(byComfort[0]! + byComfort[1]! - 45) < 1e-9);
    assert.ok(Math.abs(byComfort[0]! - 9) < 1e-6);
    assert.ok(Math.abs(byComfort[1]! - 36) < 1e-6);

    // Over-range total (> 30 + 60 = 90) still sums exactly to total.
    const over = AutoMovieKinematicsRigAsking.divide({
      rig: resolvedHinge,
      use: { coordinates: Int32Array.of(0, 1), shares: null },
      total: 110,
    });
    assert.ok(Math.abs(over[0]! + over[1]! - 110) < 1e-9);
    assert.ok(over[0]! > 30 && over[1]! > 60);

    // 2. Unrelated multi-slide rig across spatial scales without comfort falls back to equal split.
    for (const scale of [1e-2, 1, 1e2]) {
      const slideRig: IAutoMovieRig = {
        type: "rig",
        id: `telescopic-${scale}`,
        links: [
          { id: "rail", mass: null, solids: [] },
          { id: "stage1", mass: null, solids: [] },
          { id: "stage2", mass: null, solids: [] },
        ],
        joints: [
          {
            id: "s1",
            parent: "rail",
            child: "stage1",
            frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            motion: {
              type: "axes",
              axes: [{ id: "slide", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: 0, most: 5 * scale }, rest: 0 }],
            },
          },
          {
            id: "s2",
            parent: "stage1",
            child: "stage2",
            frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            motion: {
              type: "axes",
              axes: [{ id: "slide", motion: "slide", direction: { x: 0, y: 1, z: 0 }, range: { least: 0, most: 5 * scale }, rest: 0 }],
            },
          },
        ],
      };
      const resolvedSlide = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: slideRig }));
      const equal = AutoMovieKinematicsRigAsking.divide({
        rig: resolvedSlide,
        use: { coordinates: Int32Array.of(0, 1), shares: null },
        total: 6 * scale,
      });
      assert.ok(Math.abs(equal[0]! - 3 * scale) < 1e-9 * scale);
      assert.ok(Math.abs(equal[1]! - 3 * scale) < 1e-9 * scale);
    }
  });
});
