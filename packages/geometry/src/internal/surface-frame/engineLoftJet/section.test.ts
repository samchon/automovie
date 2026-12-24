import assert from "node:assert/strict";
import { test } from "vitest";

import type { IControls } from "./IControls";
import { section } from "./section";
import type { IAutoMovieLoftSectionJet } from "../../../geometry/loft/IAutoMovieLoftSectionJet";

const N: number = 4;
const block = (x: number, z: number): number[] => [...new Array<number>(N).fill(x), ...new Array<number>(N).fill(z)];
const near = (actual: readonly number[], expected: readonly number[]): boolean =>
  actual.length === expected.length && actual.every((value: number, index: number): boolean => Math.abs(value - expected[index]!) < 1e-12);

void test("reads the value, slope and curvature rows as the section's p, s and ss", (): void => {
  const controls: IControls = {
    a: { value: [], slope: [] },
    b: { value: [], slope: [] },
    weights: [],
    c: [block(2, 3), block(5, 7), block(11, 13)],
  };
  const jet: IAutoMovieLoftSectionJet = section(controls, N, 0.7);
  assert.ok(near(jet.p, [2, 3]));
  assert.ok(near(jet.s, [5, 7]));
  assert.ok(near(jet.ss, [11, 13]));
});

void test("reads a constant ring's phase derivatives as zero", (): void => {
  const controls: IControls = {
    a: { value: [], slope: [] },
    b: { value: [], slope: [] },
    weights: [],
    c: [block(2, 3), block(5, 7), block(11, 13)],
  };
  const jet: IAutoMovieLoftSectionJet = section(controls, N, 2.1);
  assert.ok(near(jet.t, [0, 0]));
  assert.ok(near(jet.st, [0, 0]));
  assert.ok(near(jet.tt, [0, 0]));
});
