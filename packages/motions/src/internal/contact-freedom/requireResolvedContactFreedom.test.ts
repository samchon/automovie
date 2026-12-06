import type {
  IAutoMovieMotionContactFreedom,
  IAutoMovieMotionFrameTarget,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareResolvedContactFreedomMirror } from "./prepareResolvedContactFreedomMirror";
import { prepareResolvedContactFreedomPoint } from "./prepareResolvedContactFreedomPoint";
import { prepareResolvedContactFreedomRotation } from "./prepareResolvedContactFreedomRotation";
import { readResolvedContactFreedomResidualAxes } from "./readResolvedContactFreedomResidualAxes";
import { readResolvedContactFreedomTurnAxis } from "./readResolvedContactFreedomTurnAxis";
import { requireResolvedContactFreedom } from "./requireResolvedContactFreedom";

const world: IAutoMovieMotionFrameTarget = {
  type: "world",
  transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
};
const unresolved: [IAutoMovieMotionContactFreedom, string][] = [
  [{ type: "path", along: world, length: 1 }, "freedom.along"],
  [{ type: "slab", normal: { x: 0, y: 1, z: 0 }, of: world }, "freedom.of"],
];

/** Whether a call refuses an unresolved freedom on the given axis. */
function refuses(axis: string): (error: unknown) => boolean {
  return (error: unknown): boolean =>
    error instanceof AutoMovieMotionHumanRefusal &&
    error.kind === "parameter" &&
    error.axis === axis &&
    error.value === world;
}

test("admits a freedom whose directions are in the limb and refuses a world-framed one on its frame", () => {
  for (const freedom of [
    undefined,
    { type: "fixed" },
    { type: "slab", normal: { x: 0, y: 1, z: 0 } },
    { type: "cone", axis: { x: 0, y: 0, z: 1 }, from: 20, to: 60 },
  ] as const)
    assert.doesNotThrow((): void => requireResolvedContactFreedom(freedom));
  for (const [freedom, axis] of unresolved)
    assert.throws((): void => requireResolvedContactFreedom(freedom), refuses(axis));
});

test("refuses an unresolved freedom in every resolved reader before binding it", () => {
  const readers: ((freedom: IAutoMovieMotionContactFreedom) => unknown)[] = [
    (freedom) => prepareResolvedContactFreedomMirror((v) => v)(freedom),
    (freedom) => prepareResolvedContactFreedomPoint({ x: 0, y: 0, z: 0 }, undefined, freedom),
    (freedom) => prepareResolvedContactFreedomRotation(freedom),
    (freedom) => readResolvedContactFreedomResidualAxes(freedom),
    (freedom) => readResolvedContactFreedomTurnAxis(freedom),
  ];
  for (const read of readers)
    for (const [freedom, axis] of unresolved)
      assert.throws((): unknown => read(freedom), refuses(axis));
});
