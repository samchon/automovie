import assert from "node:assert/strict";
import { test } from "vitest";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { near } from "../test/trial/near";
import { foldedHeight } from "./foldedHeight";
import { prepareLevelFrame } from "./prepareLevelFrame";

/** A chain whose first joint lies over a contact that is some metres high and aside. */
const reach = (
  folded: number | undefined,
  [aside, height]: readonly [aside: number, height: number] = [0, 0],
  fixed: boolean = true,
): AutoMovieKinematicsMassMovement.IReach => ({
  span: 0.6, fixed, ...(folded === undefined ? {} : { folded }),
  middle: { kind: "place", width: 3, times: Float64Array.of(0, 1), coefficients: Float64Array.of(aside, 0, 0, 0, height, 0, 0, 0, 0, 0, 0, 0) },
});

const heightOf = (...reaches: readonly AutoMovieKinematicsMassMovement.IReach[]): number => foldedHeight(
  reaches, 0, "right", { x: 0, y: 0, z: 0 }, prepareLevelFrame({ x: 0, y: 1, z: 0 }),
);

test("a mass gets as low as its folded chains leave it over its contacts", (): void => {
  near(heightOf(reach(0.205)), 0.205, 1e-12, "straight above");
  // 0.2 m of chain that go 0.12 m aside leave 0.16 m, over a contact 0.05 m high.
  near(heightOf(reach(0.2, [0.12, 0.05])), 0.21, 1e-12, "beside its contact");
  near(heightOf(reach(0.205), reach(0.3)), 0.3, 1e-12, "the one that folds least");
});

test("a chain says nothing where the mass gets past it", (): void => {
  assert.equal(heightOf(), -Infinity);
  assert.equal(heightOf(reach(0.2, [0.21, 0])), -Infinity, "beside the ball");
  assert.equal(heightOf(reach(undefined)), -Infinity, "a chain that hangs or turns over");
  assert.equal(heightOf(reach(0.2, [0, 0], false)), -Infinity, "a contact that slides along");
});
