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
    const { origin, along }: IHumanRigFrame = frame(bone + 0.5);
    near(V.norm(V.sub(origin, V.scale(V.add(from, to), 0.5))), 0, 1e-9);
    near(V.dot(along, V.unit(V.sub(to, from))!), 1, 1e-9);
  }
});

test("joints that coincide are refused", (): void => {
  assert.throws(() => frameHumanLimb([[0, 0, 0], [0, 0, 0]], [0, 0, 1]), RangeError);
});

test("a section search uses the same plane as the drawing at bends, on bones and beyond the ends", (): void => {
  const path: ReturnType<typeof frameHumanLimb> = frameHumanLimb(JOINTS, [0, 0, 1]);
  const point: AutoMovieVector3Tuple = [7, -326, 2];
  for (const place of [3.2, -0.2, 1.5, 0.5, 1.2, 2, 1.2]) {
    const { along, origin }: IHumanRigFrame = path(place);
    assert.equal(path.ahead(point, place), V.dot(along, V.sub(point, origin)));
  }
});

test("a bend reads the three joint positions once without drawing the straight segment underneath", (): void => {
  let reads: number = 0;
  const counted: AutoMovieVector3Tuple[] = JOINTS.map((point: AutoMovieVector3Tuple): AutoMovieVector3Tuple => new Proxy(point, {
    get(target: AutoMovieVector3Tuple, key: string | symbol, receiver: unknown): unknown {
      if (key === "0" || key === "1" || key === "2") ++reads;
      return Reflect.get(target, key, receiver);
    },
  }));
  const drawn: ReturnType<typeof frameHumanLimb> = frameHumanLimb(counted, [0, 0, 1]);
  const point: AutoMovieVector3Tuple = [5, -280, 4];
  for (const [place, joints] of [[1.25, 3], [2.8, 2]] as const) {
    const { origin, along }: IHumanRigFrame = frame(place);
    reads = 0;
    assert.equal(drawn.ahead(point, place), V.dot(along, V.sub(point, origin)));
    assert.equal(reads, 3 * joints);
  }
});
