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

  test("stated shares and single coordinates skip comfort reads and water-filling touches only used coordinates", (): void => {
    for (const totalCoords of [8, 16]) {
      const rig: IAutoMovieRig = {
        type: "rig",
        id: `chain-${totalCoords}`,
        links: Array.from({ length: totalCoords + 1 }, (_, i) => ({ id: `l${i}`, mass: null, solids: [] })),
        joints: Array.from({ length: totalCoords }, (_, i) => ({
          id: `j${i}`,
          parent: `l${i}`,
          child: `l${i + 1}`,
          frame: { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
          motion: {
            type: "axes" as const,
            axes: [{
              id: "turn",
              motion: "turn" as const,
              direction: { x: 0, y: 0, z: 1 },
              range: { least: -60, most: 60 },
              rest: 0,
              comfort: { type: "square" as const, below: i === 0 ? 4 : 1, above: i === 0 ? 4 : 1 },
            }],
          },
        })),
      };
      const admitted = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig }));
      let usedReads = 0;
      let unusedReads = 0;
      const watchedJoints = admitted.rig.joints!.map((joint, idx) => {
        assert.equal(joint.motion.type, "axes");
        const axis = joint.motion.axes[0]!;
        const comfort = axis.comfort;
        return {
          ...joint,
          motion: {
            ...joint.motion,
            axes: [{
              ...axis,
              get comfort() {
                if (idx < 2) ++usedReads;
                else ++unusedReads;
                return comfort;
              },
            }],
          },
        };
      });
      const watched = { ...admitted, rig: { ...admitted.rig, joints: watchedJoints } };
      // Single coordinate and explicit shares skip comfort lookups completely.
      assert.deepEqual(
        AutoMovieKinematicsRigAsking.divide({ rig: watched, use: { coordinates: Int32Array.of(0), shares: null }, total: 20 }),
        [20],
      );
      assert.deepEqual(
        AutoMovieKinematicsRigAsking.divide({
          rig: watched,
          use: { coordinates: Int32Array.of(0, 1), shares: Float64Array.of(0.25, 0.75) },
          total: 40,
        }),
        [10, 30],
      );
      assert.equal(usedReads, 0);
      assert.equal(unusedReads, 0);

      // Comfort water-filling reads only the 2 used coordinates regardless of rig size (8 vs 16).
      const first = AutoMovieKinematicsRigAsking.divide({
        rig: watched,
        use: { coordinates: Int32Array.of(0, 1), shares: null },
        total: 45,
      });
      assert.ok(usedReads > 0 && usedReads <= 4);
      assert.equal(unusedReads, 0);
      assert.ok(Math.abs(first[0]! - 9) < 1e-6 && Math.abs(first[1]! - 36) < 1e-6);
      const edited = AutoMovieKinematicsRigAsking.divide({
        rig: watched,
        use: { coordinates: Int32Array.of(0, 1), shares: null },
        total: 25,
      });
      assert.ok(Math.abs(edited[0]! - 5) < 1e-6 && Math.abs(edited[1]! - 20) < 1e-6);
      assert.deepEqual(
        AutoMovieKinematicsRigAsking.divide({ rig: watched, use: { coordinates: Int32Array.of(0, 1), shares: null }, total: 45 }),
        first,
      );
      assert.equal(unusedReads, 0);
    }
  });
});
