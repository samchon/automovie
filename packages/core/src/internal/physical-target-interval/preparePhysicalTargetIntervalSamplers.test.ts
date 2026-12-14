import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMoviePhysicalTargetInterval,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { preparePhysicalTargetIntervalClock } from "./preparePhysicalTargetIntervalClock";
import { preparePhysicalTargetIntervalSamplers } from "./preparePhysicalTargetIntervalSamplers";

function at(x: number, y: number): IAutoMovieRigidTransform {
  return { position: { x, y, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

const PLAN: IAutoMoviePhysicalTargetInterval.IPlan = {
  step: 1,
  revision: 0,
  start: 0,
  from: { a: at(0, 0), b: at(0, 0) },
  targets: { a: at(1, 0), b: at(0, 2) },
};

describe("preparePhysicalTargetIntervalSamplers", () => {
  test("moves each bone at displacement/duration along the clock", () => {
    const sample = preparePhysicalTargetIntervalSamplers(
      PLAN,
      0.5,
      preparePhysicalTargetIntervalClock(0, 0.5),
    );
    const mid = sample(0.25);
    assert.deepEqual(Object.keys(mid), ["a", "b"]);
    assert.deepEqual(mid.a!.pose.position, { x: 0.5, y: 0, z: 0 });
    assert.deepEqual(mid.b!.pose.position, { x: 0, y: 1, z: 0 });
    assert.deepEqual(mid.a!.velocity, { x: 2, y: 0, z: 0 });
    assert.deepEqual(mid.b!.velocity, { x: 0, y: 4, z: 0 });
    assert.deepEqual(sample(1).b!.pose.position, { x: 0, y: 2, z: 0 });
  });

  test("prepares only the selection and reads only the selected", () => {
    const fraction = preparePhysicalTargetIntervalClock(0, 0.5);
    assert.deepEqual(
      Object.keys(preparePhysicalTargetIntervalSamplers(PLAN, 0.5, fraction, ["b"])(0)),
      ["b"],
    );
    assert.deepEqual(
      Object.keys(preparePhysicalTargetIntervalSamplers(PLAN, 0.5, fraction)(0, ["a"])),
      ["a"],
    );
  });
});
