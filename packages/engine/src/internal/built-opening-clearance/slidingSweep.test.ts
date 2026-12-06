import type { IAutoMovieMovablePanel, IAutoMovieTravelMotionPrismatic } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IPiece } from "./IPiece";
import type { Sweep } from "./Sweep";
import { slidingSweep } from "./slidingSweep";

const IDENTITY: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const PANEL = { id: "leaf", element: "leaf", width: 1, height: 2 } as IAutoMovieMovablePanel;
const slide = (axis: { x: number; y: number; z: number }): IAutoMovieTravelMotionPrismatic => ({ kind: "prismatic", axis, min: 0, max: 3 });
const piece = (x0: number, x1: number, low: number = 0, high: number = 1): IPiece => ({
  node: "crate",
  box: { min: { x: x0, y: low, z: -0.5 }, max: { x: x1, y: high, z: 0.5 } },
  hull: [
    { x: x0, y: -0.5 },
    { x: x1, y: -0.5 },
    { x: x1, y: 0.5 },
    { x: x0, y: 0.5 },
  ],
  low,
  high,
});

void test("reads the nearest travel at which a sliding leaf meets a piece", (): void => {
  const sweep: Sweep | null = slidingSweep(IDENTITY, PANEL, slide({ x: 2, y: 0, z: 0 }));
  assert.notEqual(sweep, null);
  assert.equal(sweep!(piece(2, 2.5)), 1);
  assert.equal(sweep!(piece(0.5, 0.8)), 0);
});

void test("reads no contact behind the travel, beyond it or outside the leaf's heights", (): void => {
  const sweep: Sweep = slidingSweep(IDENTITY, PANEL, slide({ x: 1, y: 0, z: 0 }))!;
  assert.equal(sweep(piece(-2, -1.5)), null);
  assert.equal(sweep(piece(4.5, 5)), null);
  assert.equal(sweep(piece(2, 2.5, 5, 6)), null);
});

void test("leaves a travel with a vertical component to the bounds comparison", (): void => {
  assert.equal(slidingSweep(IDENTITY, PANEL, slide({ x: 1, y: 1, z: 0 })), null);
});
