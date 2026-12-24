import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanRigFrame } from "../IHumanRigFrame";
import { frameHumanLimb } from "./frameHumanLimb";

const JOINTS: readonly AutoMovieVector3Tuple[] = [[0, 0, 0], [10, -300, 0], [0, -560, 60], [30, -640, 90]];
const frame: (place: number) => IHumanRigFrame = frameHumanLimb(JOINTS, [0, 0, 1]);

const near = (actual: number, expected: number, tolerance: number): void =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not ${expected}`);

test("the sections of a bent limb are square and follow each other without a jump", (): void => {
  let last: IHumanRigFrame = frame(-0.2);
  for (let place: number = -0.2; place <= 3.2; place += 0.01) {
    const now: IHumanRigFrame = frame(place);
    for (const axis of [now.along, now.front, now.side]) near(V.norm(axis), 1, 1e-9);
    near(V.dot(now.along, now.front), 0, 1e-9);
    near(V.dot(now.along, now.side), 0, 1e-9);
    assert.ok(V.norm(V.sub(now.origin, last.origin)) < 3.1, `${place}`);
    assert.ok(V.dot(now.along, last.along) > 0.999 && V.dot(now.front, last.front) > 0.999, `${place}`);
    last = now;
  }
});

test("the middle runs through the middle of each bone and along it", (): void => {
  for (const bone of [0, 1, 2]) {
    const [from, to]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = [JOINTS[bone]!, JOINTS[bone + 1]!];
    const { origin, along } = frame(bone + 0.5);
    near(V.norm(V.sub(origin, V.scale(V.add(from, to), 0.5))), 0, 1e-9);
    near(V.dot(along, V.unit(V.sub(to, from))!), 1, 1e-9);
  }
});

test("joints that coincide are refused", (): void => {
  assert.throws(() => frameHumanLimb([[0, 0, 0], [0, 0, 0]], [0, 0, 1]), RangeError);
});
