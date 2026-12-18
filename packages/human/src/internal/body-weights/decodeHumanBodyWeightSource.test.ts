import type { AutoMovieSkinJoint } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_BODY_WEIGHTS_SOMA } from "./HUMAN_BODY_WEIGHTS_SOMA";
import type { IHumanBodyWeightSource } from "./IHumanBodyWeightSource";
import type { IHumanBodyWeightTemplate } from "./IHumanBodyWeightTemplate";
import { decodeHumanBodyWeightSource } from "./decodeHumanBodyWeightSource";

const TEMPLATE: IHumanBodyWeightTemplate = decodeHumanBodyWeightSource(
  HUMAN_BODY_WEIGHTS_SOMA,
);

test("the template's two halves mirror each other within a micrometre", (): void => {
  const { positions } = TEMPLATE;
  const sides: { right: number[]; left: number[] } = { right: [], left: [] };
  for (let i: number = 0; i < positions.length; i += 3) {
    const z: number = positions[i + 2]!;
    if (Math.abs(z) > 1e-5) (z > 0 ? sides.right : sides.left).push(Math.abs(z));
  }
  assert.ok(sides.right.length > 0);
  assert.equal(sides.right.length, sides.left.length);
  const order = (a: number, b: number): number => a - b;
  sides.right.sort(order);
  sides.left.sort(order);
  sides.right.forEach((z: number, i: number): void =>
    assert.ok(Math.abs(z - sides.left[i]!) < 1e-6),
  );
});

test("a row takes every weight its carriers' joints hold and lists each carrier once", (): void => {
  const { starts, slots, weights, joints }: IHumanBodyWeightTemplate = TEMPLATE;
  const { palette, joints: template }: IHumanBodyWeightSource =
    HUMAN_BODY_WEIGHTS_SOMA;
  assert.equal(new Set(palette).size, palette.length);
  for (let v: number = 0; v + 1 < starts.length; ++v) {
    const expected: Map<AutoMovieSkinJoint, number> = new Map();
    for (let k: number = joints.starts[v]!; k < joints.starts[v + 1]!; ++k) {
      const { carrier }: IHumanBodyWeightSource.IJoint =
        template[joints.slots[k]!]!;
      expected.set(carrier, (expected.get(carrier) ?? 0) + joints.weights[k]!);
    }
    assert.equal(starts[v + 1]! - starts[v]!, expected.size);
    for (let k: number = starts[v]!; k < starts[v + 1]!; ++k)
      assert.equal(
        weights[k],
        Math.fround(expected.get(palette[slots[k]!]!)!),
      );
  }
});
