import type { IAutoMovieVector3 as Vector } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { ILevelFrame } from "./ILevelFrame";
import type { ILevelWish } from "./ILevelWish";
import { enterMassWish } from "./enterMassWish";
import { prepareLevelFrame } from "./prepareLevelFrame";

const enter = (up: Vector, from: Vector, along: readonly (readonly [Vector, number])[]): ILevelWish => {
  const turn: ILevelFrame = prepareLevelFrame(up);
  const below: Vector = turn.enter(from);
  return enterMassWish(
    { second: 0, statement: 1, rank: null, weight: 1, along: along.map(([direction, place]) => ({ direction, place })) }, turn,
    { enter: (place) => { const { x, y, z } = turn.enter(place); return { x: x - below.x, y, z: z - below.z }; }, leave: turn.leave },
  );
};
const UP: Vector = { x: 0, y: 1, z: 0 };
const near = (one: number | null | undefined, other: number): void => assert.ok(typeof one === "number" && Math.abs(one - other) < 1e-12, `${one} is not ${other}`);

describe("A wish of a mass in level axes", (): void => {
  test("axes of the world are told by the height and by level lines from below the mass", (): void => {
    const { height, lines } = enter(UP, { x: 2, y: 1, z: 0 }, [[{ x: 1, y: 0, z: 0 }, 2.5], [UP, 0.9]]);
    near(height, 0.9);
    assert.equal(lines.length, 1);
    near(lines[0]?.value, 0.5);
  });

  test("a plane that stands upright tells the height however its directions are turned in it", (): void => {
    const { height, lines: [line] } = enter(UP, { x: 0, y: 1, z: 0 }, [[{ x: 0.6, y: 0.8, z: 0 }, 0.6 * 3 + 0.8 * 2], [{ x: -0.8, y: 0.6, z: 0 }, -0.8 * 3 + 0.6 * 2]]);
    near(height, 2);
    assert.ok(line);
    near(line.value / line.x, 3);
    near(line.y, 0);
  });

  test("a direction that leans is kept as it is and tells no height", (): void => {
    const { height, lead, lines: [line] } = enter(UP, { x: 1, y: 1, z: 0 }, [[{ x: 0.6, y: 0.8, z: 0 }, 2]]);
    assert.equal(height, null);
    assert.equal(lead, null);
    near(line?.y, 0.8);
    near(line?.value, 2 - 0.6);
  });

  test("upright is what stands against the weight, wherever that points", (): void => {
    const { height, lines } = enter({ x: 1, y: 0, z: 0 }, { x: 4, y: 0, z: 0 }, [[{ x: 1, y: 0, z: 0 }, 5]]);
    near(height, 5);
    assert.deepEqual(lines, []);
  });

  test("a wish without a direction asks nothing", (): void => {
    const { height, lines } = enter(UP, UP, []);
    assert.equal(height, null);
    assert.deepEqual(lines, []);
  });
});
