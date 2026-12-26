import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_DIGIT_DETAIL } from "./HUMAN_DIGIT_DETAIL";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { partHumanToes } from "./partHumanToes";

const RADIUS: number = 8;
const LENGTH: number = 20;
/** Three cells of the skin. */
const GAP: number = 3 * HUMAN_DIGIT_DETAIL;
/** A place in the web and one before it. */
const [WEB, FREE]: readonly [number, number] = [1.2, 2.3];

/** A straight round toe that runs forward from its root, in millimetres. */
function toeAt(left: number, root: number): IHumanLimbTube {
  return {
    reach: { from: 0, root: 0, to: 3, depth: 0 }, girdle: RADIUS,
    frame: (place) => ({ origin: [left, 0, root + LENGTH * place], side: [1, 0, 0], front: [0, 1, 0], along: [0, 0, 1] }),
    bearing: ([x, y]: AutoMovieVector3Tuple): ReturnType<IHumanLimbTube["bearing"]> => ({ direction: AutoMovieGeometryMath.atan2(y, x - left) * 180 / Math.PI, out: V.unit([x - left, y, 0]) ?? [1, 0, 0] }),
    at: (place, direction) => {
      const turn: number = direction * Math.PI / 180;
      return [left + RADIUS * AutoMovieGeometryMath.cos(turn), RADIUS * AutoMovieGeometryMath.sin(turn), root + LENGTH * place];
    },
    placeOf: ([, , z]) => (z - root) / LENGTH,
    over: ([x, y]: AutoMovieVector3Tuple): number => AutoMovieGeometryMath.hypot(x - left, y) - RADIUS,
  };
}

/** Skins of two toes where they face each other, so far forward on the foot. */
function facing([one, other]: readonly IHumanLimbTube[], forward: number): [number, number] {
  return [one!.at(one!.placeOf([0, 0, forward])!, 0)[0], other!.at(other!.placeOf([0, 0, forward])!, 180)[0]];
}

test("before the web, toes that touch part by three cells, each by the same", (): void => {
  for (const between of [0.8 * RADIUS, 2 * RADIUS - 1]) for (const shift of [0, 4]) {
    const [one, other]: [number, number] = facing(partHumanToes([toeAt(0, 0), toeAt(between, shift)]), FREE * LENGTH + shift);
    assert.ok(other - one >= GAP - 1e-9, `${between}: ${other - one}`);
    assert.ok(Math.abs((one + other - between) / 2) < 1e-9);
  }
});

test("in the web the skins reach into each other, however far apart the toes lie", (): void => {
  for (const between of [0.8 * RADIUS, 2 * RADIUS - 1, 2 * RADIUS + 0.5, 2 * RADIUS + 5]) {
    const [one, other]: [number, number] = facing(partHumanToes([toeAt(0, 0), toeAt(between, 0)]), WEB * LENGTH);
    assert.ok(one - other >= GAP - 1e-9, `${between}: ${one - other}`);
  }
});

test("the gap opens steadily, without a pocket and without a fold", (): void => {
  for (const between of [0.8 * RADIUS, 2 * RADIUS + 3]) {
    const toes: IHumanLimbTube[] = partHumanToes([toeAt(0, 0), toeAt(between, 2)]);
    let last: number = -Infinity;
    for (let forward: number = LENGTH; forward < 2.6 * LENGTH; forward += 0.25) {
      const [one, other]: [number, number] = facing(toes, forward);
      assert.ok(other - one >= last - 1e-9, `${between} at ${forward}`);
      assert.ok(Math.abs((one + other - between) / 2) < 1e-9);
      last = other - one;
    }
  }
});

test("toes that lie farther apart than the gap keep their skin before the web", (): void => {
  const [one, other]: [number, number] = facing(partHumanToes([toeAt(0, 0), toeAt(2 * RADIUS + 7, 0)]), FREE * LENGTH);
  assert.ok(Math.abs(other - one - 7) < 0.01);
});

test("the back and the sole of a toe keep their skin", (): void => {
  const plain: IHumanLimbTube = toeAt(0, 0);
  const [toe] = partHumanToes([plain, toeAt(2 * RADIUS, 0)]);
  for (const place of [WEB, FREE]) for (const direction of [90, 180, 270])
    assert.ok(V.norm(V.sub(toe!.at(place, direction), plain.at(place, direction))) < 1e-3);
});

test("a toe alone keeps its skin", (): void => {
  const plain: IHumanLimbTube = toeAt(0, 0);
  const point: AutoMovieVector3Tuple = plain.at(WEB, 30);
  const [single]: IHumanLimbTube[] = partHumanToes([plain]);
  assert.equal(single, plain);
  assert.deepEqual(single!.at(WEB, 30), point);
});
