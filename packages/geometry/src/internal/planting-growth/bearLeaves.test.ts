import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMoviePlantingDomain,
  IAutoMoviePlantingFoliage,
  IAutoMoviePlantingLeaf,
  IAutoMovieVector3,
} from "@automovie/interface";

import { bearLeaves } from "./bearLeaves";
import { leavesOf } from "./leavesOf";

const rotateVector = AutoMovieGeometryQuaternion.rotateVector;

function recipe(foliage: IAutoMoviePlantingFoliage | null): IAutoMoviePlantingDomain {
  return {
    version: 1,
    id: "shrub",
    units: "meter",
    seed: 3,
    structure: {
      levels: 1,
      axis: { x: 0, y: 1, z: 0 },
      length: 1,
      radius: 0.05,
      lengthRatio: 0.5,
      radiusRatio: 0.5,
      children: [{ id: "a", direction: { x: 1, y: 1, z: 0 }, offset: 1 }],
      directionJitter: 0,
      lengthJitter: 0,
      gravitropism: 0,
    },
    growth: { stage: 1, onset: 0 },
    pruning: { kind: "none" },
    foliage,
    budget: { maxBranches: 10, maxLeaves: 60 },
  };
}

const still: IAutoMoviePlantingFoliage = {
  density: 2,
  minLevel: 0,
  size: { x: 0.1, y: 0.2, z: 0.01 },
  scaleJitter: 0,
  rollJitter: 0,
};

function bear(
  foliage: IAutoMoviePlantingFoliage | null,
  length: number,
  level: number = 0,
  count: number = leavesOf(foliage, level, length),
): IAutoMoviePlantingLeaf[] {
  return bearLeaves({
    domain: recipe(foliage),
    branch: "trunk",
    level,
    key: 5,
    base: { x: 0, y: 0, z: 0 },
    axis: { x: 0, y: 1, z: 0 },
    length,
    radiusStart: 0.05,
    radiusEnd: 0.03,
    count,
  });
}

test("bears floor(density * length) leaves at the centres of equal spans", () => {
  const leaves: IAutoMoviePlantingLeaf[] = bear(still, 1);
  assert.deepEqual(
    leaves.map((leaf) => [leaf.id, leaf.branch, leaf.translation, leaf.scale]),
    [
      ["trunk:leaf#0", "trunk", { x: 0, y: 0.25, z: 0 }, { x: 0.1, y: 0.2, z: 0.01 }],
      ["trunk:leaf#1", "trunk", { x: 0, y: 0.75, z: 0 }, { x: 0.1, y: 0.2, z: 0.01 }],
    ],
  );
  assert.deepEqual(
    bear(still, 0.9).map((leaf) => leaf.translation),
    [{ x: 0, y: 0.45, z: 0 }],
  );
});

test("aligns an upright leaf without roll to identity", () => {
  // Along +y the alignment is identity, and zero roll jitter is identity.
  for (const leaf of bear(still, 1)) {
    const { x, y, z, w } = leaf.rotation;
    assert.ok(x === 0 && y === 0 && z === 0 && w === 1, JSON.stringify(leaf.rotation));
  }
});

test("bears nothing without foliage or below the foliage level", () => {
  assert.deepEqual(bear(null, 1), []);
  assert.deepEqual(bear({ ...still, minLevel: 1 }, 1), []);
});

/** The middle of a blade's base edge, and its unit directions. */
function pose(leaf: IAutoMoviePlantingLeaf): Record<"base" | "blade" | "face", IAutoMovieVector3> {
  const blade: IAutoMovieVector3 = rotateVector(leaf.rotation, { x: 0, y: 1, z: 0 });
  return {
    base: {
      x: leaf.translation.x - (blade.x * leaf.scale.y) / 2,
      y: leaf.translation.y - (blade.y * leaf.scale.y) / 2,
      z: leaf.translation.z - (blade.z * leaf.scale.y) / 2,
    },
    blade,
    face: rotateVector(leaf.rotation, { x: 0, y: 0, z: 1 }),
  };
}

test("stands an attached blade off the twig's surface at its insertion angle, upper face to the tip", () => {
  for (const insertionDeg of [20, 60, 90, 130]) {
    const leaves: IAutoMoviePlantingLeaf[] = bear(
      { ...still, density: 5, rollJitter: 0.7, scaleJitter: 0.4, attachment: { divergenceDeg: 137.5, petiole: 0.02, insertionDeg } },
      1,
    );
    assert.equal(leaves.length, 5);
    for (const [index, leaf] of leaves.entries()) {
      const { base, blade, face } = pose(leaf);
      // The trunk's radius falls from 0.05 to 0.03 over its metre.
      const along: number = (index + 0.5) / 5;
      assert.ok(Math.abs(base.y - along) < 1e-12);
      assert.ok(Math.abs(Math.hypot(base.x, base.z) - (0.05 - 0.02 * along + 0.02)) < 1e-12);
      assert.ok(Math.abs(blade.y - Math.cos((insertionDeg * Math.PI) / 180)) < 1e-12);
      // The blade leans straight away from the twig, never sideways.
      assert.ok(blade.x * base.x + blade.z * base.z > 0);
      assert.ok(Math.abs(blade.x * base.z - blade.z * base.x) < 1e-12);
      assert.ok(face.y > 0);
    }
  }
});

test("turns each attached leaf from the last by the divergence, counterclockwise seen from the tip", () => {
  const leaves: IAutoMoviePlantingLeaf[] = bear(
    { ...still, density: 4, attachment: { divergenceDeg: 90, petiole: 0, insertionDeg: 90 } },
    1,
  );
  const headings: number[] = leaves.map((leaf): number => {
    const { base } = pose(leaf);
    return Math.atan2(base.x, base.z);
  });
  for (let index: number = 1; index < headings.length; ++index) {
    const turn: number = headings[index]! - headings[index - 1]!;
    assert.ok(Math.abs(Math.sin(turn) - 1) < 1e-12, `${turn}`);
  }
});

test("spreads fewer leaves than the density asks over the whole branch", () => {
  assert.deepEqual(
    bear(still, 1, 0, 1).map((leaf) => leaf.translation),
    [{ x: 0, y: 0.5, z: 0 }],
  );
  assert.deepEqual(bear(still, 1, 0, 0), []);
});
