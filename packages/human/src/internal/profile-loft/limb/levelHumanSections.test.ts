import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanRigFrame } from "../IHumanRigFrame";
import { frameHumanLimb } from "./frameHumanLimb";
import { levelHumanSections } from "./levelHumanSections";

/** A trunk that leans forward and a neck that leans farther. */
const JOINTS: readonly AutoMovieVector3Tuple[] = [[0, 0, 0], [0, 200, 10], [0, 400, 20], [0, 500, 60]];
const AHEAD: AutoMovieVector3Tuple = [0, 0, 1];
const LEVEL = { until: 1.4, turned: 2.2 } as const;
const bones: ReturnType<typeof frameHumanLimb> = frameHumanLimb(JOINTS, AHEAD);
const frame: ReturnType<typeof frameHumanLimb> = levelHumanSections(bones, LEVEL);
/** Way between two directions of unit length. */
const apart = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number => AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(a, b));

test("the lower sections lie level and the upper ones across the bones, all about the middle of the limb", (): void => {
  for (const place of [0, 0.7, LEVEL.until]) {
    const { along, front, side }: IHumanRigFrame = frame(place);
    assert.ok(Math.max(apart(along, [0, 1, 0]), apart(front, AHEAD), apart(side, [1, 0, 0])) < 1e-12, `${place}`);
  }
  for (const place of [LEVEL.turned, 2.8]) assert.deepEqual(frame(place), bones(place));
  for (const place of [0, 1, 1.8, 2.5]) assert.deepEqual(frame(place).origin, bones(place).origin);
});

test("the sections turn from level to across the bones without a step, and stay square", (): void => {
  const lean = (place: number): number => frame(place).along[2];
  for (let place: number = 1.3; place < 2.3; place += 0.01) {
    assert.ok(lean(place + 0.01) >= lean(place) - 1e-12 && lean(place + 0.01) - lean(place) < 0.02, `${place}`);
    const { along, front, side }: IHumanRigFrame = frame(place);
    assert.ok(Math.max(Math.abs(AutoMovieGeometrySolidVector.dot(along, front)), Math.abs(AutoMovieGeometrySolidVector.dot(along, side)), Math.abs(AutoMovieGeometrySolidVector.dot(front, side))) < 1e-12);
  }
});

test("a point lies ahead of a level section by its height over it", (): void => {
  const { origin }: IHumanRigFrame = frame(1);
  assert.ok(Math.abs(frame.ahead(AutoMovieGeometrySolidVector.add(origin, [7, 3, -40]), 1) - 3) < 1e-12);
});
