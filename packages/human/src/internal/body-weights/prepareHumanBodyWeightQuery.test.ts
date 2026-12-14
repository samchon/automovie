import assert from "node:assert/strict";
import type { AutoMovieSkinJoint, AutoMovieVector3Tuple } from "@automovie/interface";
import { test } from "vitest";

import type { IHumanBodyWeightSource } from "./IHumanBodyWeightSource";
import { prepareHumanBodyWeightQuery } from "./prepareHumanBodyWeightQuery";

/** Two nearby sheets have disjoint bone rows and independently wound faces. */
function sheets(opposed: boolean): ReturnType<typeof prepareHumanBodyWeightQuery> {
  function pack(input: Float32Array | Uint8Array | Uint16Array | Uint32Array): string {
    return Buffer.from(input.buffer, input.byteOffset, input.byteLength).toString("base64");
  }
  const source: IHumanBodyWeightSource = {
    palette: ["hips", "spine", "chest", "neck"],
    landmarks: {
      hips: [0, 0, 0], spine: [1, 0, 0], chest: [0, 1, 0], neck: [0, 0, 1],
    },
    positions: pack(Float32Array.of(
      0, 0, -0.01, 1, 0, -0.01, 1, 1, -0.01, 0, 1, -0.01,
      0, 0, 0.01, 1, 0, 0.01, 1, 1, 0.01, 0, 1, 0.01,
    )),
    indices: pack(Uint16Array.of(
      0, 1, 2, 0, 2, 3,
      ...(opposed ? [4, 6, 5, 4, 7, 6] : [4, 5, 6, 4, 6, 7]),
    )),
    starts: pack(Uint32Array.of(0, 1, 2, 3, 4, 5, 6, 7, 8)),
    slots: pack(Uint8Array.of(0, 0, 0, 0, 1, 1, 1, 1)),
    weights: pack(new Float32Array(8).fill(1)),
  };
  const target: Map<AutoMovieSkinJoint, AutoMovieVector3Tuple> = new Map();
  for (const joint of source.palette) target.set(joint, source.landmarks[joint]!);
  return prepareHumanBodyWeightQuery(source, target, Math.SQRT2);
}

/**
 * @evidence contracts/development/common.md#meaningful-documentation A shift to a nearer sheet of like orientation must not tear a continuous weight field.
 * @evidence contracts/development/testing.md#behavioral-verification Read the registered binding on and around the bisector and outside the admitted distance and orientation.
 * @evidence contracts/development/testing.md#independent-expectations Reflection exchanges equally weighted sheets at the bisector, giving half the total to each bone.
 */
test("a trusted sample varies continuously across the bisector of two registered sheets", (): void => {
  const query: ReturnType<typeof prepareHumanBodyWeightQuery> = sheets(false);
  const row: Map<AutoMovieSkinJoint, number> = new Map();
  for (const z of [-1e-8, 0, 1e-8]) {
    assert.ok(query([0.25, 0.4, z], [0, 0, 1], row));
    // Both sides converge to equal shares by reflection. A movement of
    // 10 nm over the 20 mm gap must resolve below one part per million.
    for (const bone of ["hips", "spine"] as const)
      assert.ok(Math.abs((row.get(bone) ?? 0) - 0.5) < 1e-6);
  }
  assert.equal(query([0.25, 0.4, 0], [0, 0, -1], row), false);
  assert.equal(query([0.25, 0.4, 1], [0, 0, 1], row), false);
});

/**
 * @evidence contracts/development/common.md#meaningful-documentation At a fold, neighbours on the opposing surface can carry a different bone from the nearest compatible patch.
 * @evidence contracts/development/testing.md#behavioral-verification Bind a point inside each sheet and then reverse its normal, reusing the same output row.
 * @evidence contracts/development/testing.md#independent-expectations All four corners on each side belong exclusively to one joint. The reverse winding of the other four corners excludes every contribution from that side.
 */
test("a trusted sheet excludes donors facing the other way", (): void => {
  const query: ReturnType<typeof prepareHumanBodyWeightQuery> = sheets(true);
  const row: Map<AutoMovieSkinJoint, number> = new Map();
  for (const [z, bone, direction] of [
    [-0.01, "hips", 1],
    [0.01, "spine", -1],
  ] as const) {
    const point: AutoMovieVector3Tuple = [0.25, 0.4, z];
    assert.ok(query(point, [0, 0, direction], row));
    assert.ok(Math.abs((row.get(bone) ?? 0) - 1) < 1e-12, JSON.stringify([...row]));
    assert.equal(row.size, 1);
    assert.equal(query(point, [0, 0, -direction], row), false);
    assert.equal(row.size, 0);
  }
});

test("enforces the Abdrashitov et al. 5% diagonal and 35 degree trust thresholds", (): void => {
  const query: ReturnType<typeof prepareHumanBodyWeightQuery> = sheets(false);
  const diagonal: number = Math.SQRT2;
  const row: Map<AutoMovieSkinJoint, number> = new Map();
  // Upper sheet lies on z = 0.01 with outward normal (0, 0, 1).
  assert.equal(query([0.5, 0.5, 0.01 + 0.0499 * diagonal], [0, 0, 1], row), true);
  assert.ok(row.size > 0);
  assert.equal(query([0.5, 0.5, 0.01 + 0.0501 * diagonal], [0, 0, 1], row), false);
  assert.equal(row.size, 0);
  const insideAngle: number = (34.9 * Math.PI) / 180;
  const outsideAngle: number = (35.1 * Math.PI) / 180;
  assert.equal(
    query([0.5, 0.5, 0.01], [Math.sin(insideAngle), 0, Math.cos(insideAngle)], row),
    true,
  );
  assert.ok(row.size > 0);
  assert.equal(
    query([0.5, 0.5, 0.01], [Math.sin(outsideAngle), 0, Math.cos(outsideAngle)], row),
    false,
  );
  assert.equal(row.size, 0);
});
