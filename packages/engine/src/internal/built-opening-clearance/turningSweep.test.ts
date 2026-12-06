import type { IAutoMovieMovablePanel, IAutoMovieTravelMotionRevolute } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IPiece } from "./IPiece";
import type { Sweep } from "./Sweep";
import { turningSweep } from "./turningSweep";

const IDENTITY: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
const PANEL = { id: "leaf", element: "leaf", width: 1, height: 2 } as IAutoMovieMovablePanel;
const turn = (axis: { x: number; y: number; z: number } = { x: 0, y: 1, z: 0 }): IAutoMovieTravelMotionRevolute => ({
  kind: "revolute",
  axis,
  pivot: { x: 0, y: 0, z: 0 },
  min: 0,
  max: Math.PI / 2,
});
// A square in plan (x, z) whose corner (0.6, -0.4) is the first the leaf reaches.
const piece = (dx: number, dz: number, low: number = 0, high: number = 1): IPiece => ({
  node: "crate",
  box: { min: { x: dx, y: low, z: dz }, max: { x: dx + 0.2, y: high, z: dz + 0.2 } },
  hull: [
    { x: dx, y: dz },
    { x: dx + 0.2, y: dz },
    { x: dx + 0.2, y: dz + 0.2 },
    { x: dx, y: dz + 0.2 },
  ],
  low,
  high,
});

void test("reads the nearest turn at which a turning leaf meets a piece", (): void => {
  const sweep: Sweep | null = turningSweep(IDENTITY, PANEL, turn());
  assert.notEqual(sweep, null);
  const blockedAt: number | null = sweep!(piece(0.4, -0.6));
  assert.ok(blockedAt !== null && Math.abs(blockedAt - Math.atan2(0.4, 0.6)) < 1e-12);
  assert.equal(sweep!(piece(0.4, -0.1)), 0);
});

void test("reads no contact outside the turn or the leaf's heights", (): void => {
  const sweep: Sweep = turningSweep(IDENTITY, PANEL, turn())!;
  assert.equal(sweep(piece(0.4, 0.4)), null);
  assert.equal(sweep(piece(0.4, -0.6, 5, 6)), null);
});

void test("mirrors the turn sense through a reflecting frame", (): void => {
  const mirror: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1];
  const sweep: Sweep = turningSweep(mirror, PANEL, turn())!;
  const blockedAt: number | null = sweep(piece(0.4, 0.4));
  assert.ok(blockedAt !== null && Math.abs(blockedAt - Math.atan2(0.4, 0.6)) < 1e-12);
});

void test("leaves a sheared frame or a tilted axis to the bounds comparison", (): void => {
  assert.equal(turningSweep([2, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1], PANEL, turn()), null);
  assert.equal(turningSweep(IDENTITY, PANEL, turn({ x: 1, y: 1, z: 0 })), null);
});
