import { nclose } from "@automovie/config";
import type { IAutoMoviePhysicalShapeBox, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { identity } from "../rigid-transforms/transform/identity";
import { sweepPlanLeaf } from "./sweepPlanLeaf";

const pivot: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const leaf = [pivot, { x: 2, y: 0, z: 0 }] as const;
const piece: IAutoMoviePhysicalShapeBox = {
  kind: "box", id: "piece", material: "wood", halfExtents: { x: 0.5, y: 0.5, z: 0.5 },
  transform: { position: { x: 1, y: 0, z: -1 }, rotation: identity().rotation },
};

test("a vertical leaf reaches the near corner before a quarter turn, even over two complete turns", (): void => {
  // The ray first meets (1.5, -0.5) in the plan.
  const phase = sweepPlanLeaf(leaf, piece, { type: "hinge", pivot, degrees: 720 });
  assert.ok(phase !== null && nclose(phase, Math.atan(1 / 3) / (4 * Math.PI), Number.EPSILON));
  assert.equal(sweepPlanLeaf(leaf, piece, { type: "hinge", pivot, degrees: -90 }), null);
});

test("the tilted box's vertical edge contributes to the plan projection", (): void => {
  const tilted: IAutoMoviePhysicalShapeBox = { ...piece, halfExtents: { x: 0.5, y: 1, z: 0.125 },
    transform: { position: { x: 1, y: 0, z: -2 }, rotation: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 } } };
  assert.equal(sweepPlanLeaf(leaf, tilted,
    { type: "slide", direction: { x: 0, y: 0, z: 1 }, metres: -2 }), 0.5);
});
