import assert from "node:assert/strict";
import type { IAutoMovieResolvedBone } from "@automovie/interface";
import { test } from "vitest";

import { prepareHumanKneeFold } from "./prepareHumanKneeFold";

test("the posterior knee stays ordered across the hinge and preserves the side rail", () => {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  for (const side of ["left", "right"] as const) {
    const z = side === "left" ? -0.1 : 0.1;
    const rest = (bone: IAutoMovieResolvedBone["bone"], y: number): IAutoMovieResolvedBone => ({
      bone, localRotation: identity, worldRotation: identity, worldPosition: { x: 0, y, z },
    });
    const bone = `${side}LowerLeg` as const;
    const positions = [0.04, 0, z];
    const vertexRegions = [0];
    for (let row = -40; row <= 40; ++row) {
      positions.push(-0.06, row / 1000, z);
      vertexRegions.push(row < 0 ? 0 : 1);
    }
    const fold = prepareHumanKneeFold({
      positions, vertexRegions,
      restBones: [rest(`${side}UpperLeg`, 0.4), rest(bone, 0), rest(`${side}Foot`, -0.4)],
      jointAxes: { [bone]: {
        flexion: { x: 0, y: 0, z: -1 },
        abduction: { x: 1, y: 0, z: 0 },
        twist: { x: 0, y: 1, z: 0 },
      } },
    }, { bone, joint: 0, pairs: [[0, 1]], limit: 150 });
    assert.ok(fold);
    assert.equal(fold(0), undefined);
    for (const angle of [15, 50, 75, 90, 120, 150]) {
      const half = angle * Math.PI / 360;
      const s = Math.sin(half);
      const c = Math.cos(half);
      // A collapsed fold has lost all longitudinal separation.
      const posed = positions.map((value, i) => i % 3 === 1 ? 0 : value);
      const refine = fold(angle);
      assert.ok(refine);
      const { vertices, shifts } = refine(posed, {
        vertices: Int32Array.of(0, 41), shifts: Float64Array.of(0.001, 0, 0, 0.002, 0, 0),
      });
      assert.deepEqual(vertices, Int32Array.from(vertexRegions.keys()));
      assert.equal(shifts[0], 0.001);
      let last = -Infinity;
      for (let i = 1; i < vertices.length; ++i) {
        const x = posed[3 * i]! + shifts[3 * i]!;
        const y = posed[3 * i + 1]! + shifts[3 * i + 1]!;
        const along = x * s + y * c;
        assert.ok(along > last);
        assert.equal(shifts[3 * i + 2], 0);
        if (i === 41) assert.ok(Math.abs(Math.hypot(x, y) - 0.06) < 1e-12);
        last = along;
      }
    }
  }
});
