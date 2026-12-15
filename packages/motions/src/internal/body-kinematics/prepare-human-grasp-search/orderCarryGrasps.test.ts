import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanGraspPlacement } from "../../grasp/IHumanGraspPlacement";
import { graspPlacement } from "../../grasp/graspPlacement";
import { ORIGIN } from "../../reference-frames/ORIGIN";
import { orderCarryGrasps } from "./orderCarryGrasps";

test("stops screening after the first front wrist and keeps stable tier order", (): void => {
  const choices: IHumanGraspPlacement[] = [60, -30, 30, 0, 90, -60].map(
    (turn: number): IHumanGraspPlacement => graspPlacement(turn, 0, {
      point: ORIGIN.position, rotation: ORIGIN.rotation,
    }),
  );
  const reads: number[] = [];
  function tier({ turn }: IHumanGraspPlacement): 0 | 1 | 2 {
    reads.push(turn);
    return turn === 0 || turn === 90 ? 2 : turn < 0 ? 1 : 0;
  }
  const ordered: Generator<IHumanGraspPlacement> = orderCarryGrasps(choices, tier);
  assert.equal(ordered.next().value, choices[2]);
  assert.deepEqual(reads, [0, -30, 30]);
  assert.deepEqual([...ordered].map((item: IHumanGraspPlacement): number => item.turn),
    [60, -30, -60, 0, 90]);
  assert.deepEqual(reads, [0, -30, 30, 60, -60, 90]);
  assert.deepEqual([...orderCarryGrasps(choices, undefined)].map(
    (item: IHumanGraspPlacement): number => item.turn,
  ), [0, -30, 30, 60, -60, 90]);
});
