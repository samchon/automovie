import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { ILoftComposition } from "./ILoftComposition";
import { blendLoftReadings } from "./blendLoftReadings";
import { prepareLoftSolid } from "./prepareLoftSolid";

/** Width of the join. The finest part here has cells of 0.5, so skins that face each other join over 2. */
const RADIUS: number = 8;
const FINE: number = 0.5;
const NEAR: number = 4 * FINE;

/** A small tube. Only the size of its cells counts here. */
function part(name: string, detail: number): ILoftComposition.IPart {
  const ring = (y: number): AutoMovieVector3Tuple[] => Array.from({ length: 12 }, (_, i) => [3 * Math.cos(Math.PI * i / 6), y, 3 * Math.sin(Math.PI * i / 6)]);
  return { type: "part", name, frame: null, root: 0, solid: prepareLoftSolid({ detail, rows: [ring(0), ring(3), ring(6)], start: [0, -1, 0], end: [0, 7, 0] }) };
}
const [COARSE, SLIM] = [part("coarse", 2), part("fine", FINE)];

function read(of: ILoftComposition.IPart, distance: number, turn: number): ILoftComposition.IReading {
  return {
    distance, hold: 1, fold: 0, bare: 0,
    parts: [{ part: of, weight: 1, reading: { distance, normal: [Math.cos(turn), Math.sin(turn), 0], vertices: [0, 1, 2], shares: [1, 0, 0] } }],
  };
}
const blend = (low: number, apart: number, turn: number, passing?: boolean): ILoftComposition.IReading =>
  blendLoftReadings(read(COARSE, low, 0), read(SLIM, low + apart, turn), RADIUS, passing);

test("skins that face each other join over the cells of the finest part and stay apart beyond", (): void => {
  assert.ok(blend(1, 0, Math.PI).distance < 1 - NEAR / 5);
  assert.equal(blend(1, NEAR, Math.PI).distance, 1);
  assert.equal(blend(1, 1.5 * NEAR, Math.PI).distance, 1);
});

test("the distance has no step where the round begins and where the angle passes a right one", (): void => {
  const small: number = 1e-6;
  for (const passing of [true, false]) {
    for (const turn of [0.6 * Math.PI, 0.8 * Math.PI, Math.PI])
      assert.ok(Math.abs(blend(1, NEAR - small, turn, passing).distance - blend(1, NEAR + small, turn, passing).distance) < 1e-5);
    for (const apart of [0, NEAR / 2, NEAR, RADIUS / 2])
      assert.ok(Math.abs(blend(1, apart, Math.PI / 2 - small, passing).distance - blend(1, apart, Math.PI / 2 + small, passing).distance) < 1e-5);
  }
});

test("the floor between two skins that face each other has no step where they change places", (): void => {
  // Two walls at the same distance on both sides of the middle line, and the floor that they stand on.
  const web = (off: number): number => blendLoftReadings(
    blendLoftReadings(read(COARSE, 0.5 + off, 0), read(SLIM, 0.5 - off, Math.PI), RADIUS), read(COARSE, 0.7, 0.3 * Math.PI), RADIUS).distance;
  for (const off of [1e-3, 1e-5]) assert.ok(Math.abs(web(off) - web(-off)) < 4 * off, `${web(off) - web(-off)}`);
});

test("the order of the two readings does not matter", (): void => {
  for (const apart of [0.3, 1, 3]) for (const turn of [0.2, Math.PI / 2, 0.75 * Math.PI, Math.PI]) {
    const [low, high] = [read(COARSE, 1, 0), read(SLIM, 1 + apart, turn)];
    const [one, two] = [blendLoftReadings(low, high, RADIUS), blendLoftReadings(high, low, RADIUS)];
    assert.equal(one.distance, two.distance);
    const weights = ({ parts }: ILoftComposition.IReading): number[] => ["coarse", "fine"].map((name) => parts.find((entry) => entry.part.name === name)!.weight);
    assert.deepEqual(weights(one), weights(two));
  }
});

test("the weights sum to one, and equal skins that face each other share evenly", (): void => {
  for (const apart of [0, 1, 3]) for (const turn of [0.2, 2, Math.PI]) {
    const { parts } = blend(1, apart, turn);
    assert.ok(Math.abs(parts.reduce((sum, { weight }) => sum + weight, 0) - 1) < 1e-12);
  }
  for (const { weight } of blend(1, 0, Math.PI).parts) assert.ok(Math.abs(weight - 0.5) < 1e-9);
});

test("a fold of either skin narrows the round of a union and leaves that of a cut", (): void => {
  const width: number = RADIUS / 4;
  const [low, high] = [read(COARSE, 1, 0), read(SLIM, 1.5, Math.PI / 2)];
  const folded = (of: ILoftComposition.IReading): ILoftComposition.IReading => ({ ...of, fold: 1 / width });
  const narrow: number = blendLoftReadings(low, high, width).distance;
  assert.equal(blendLoftReadings(folded(low), high, RADIUS).distance, narrow);
  assert.equal(blendLoftReadings(low, folded(high), RADIUS).distance, narrow);
  assert.ok(blendLoftReadings(low, high, RADIUS).distance < narrow);
  assert.equal(blendLoftReadings(folded(low), high, RADIUS, false).distance, blendLoftReadings(low, high, RADIUS, false).distance);
});

test("skins that face each other beside a fold still join over the cells of the finest part", (): void => {
  const [low, high] = [read(COARSE, 1, 0), read(SLIM, 1, Math.PI)];
  assert.equal(blendLoftReadings({ ...low, fold: 1 / FINE }, high, RADIUS).distance, blendLoftReadings(low, high, RADIUS).distance);
});

test("skins at a right angle and below join as wide as the radius, whatever their cells are", (): void => {
  for (const turn of [0, 0.3, 0.45 * Math.PI]) for (const passing of [true, false]) {
    const [low, high] = [read(COARSE, 1, 0), read(SLIM, 2, turn)];
    assert.equal(blendLoftReadings(low, high, RADIUS, passing).distance,
      blendLoftReadings(low, read(COARSE, 2, turn), RADIUS, passing).distance);
  }
});
