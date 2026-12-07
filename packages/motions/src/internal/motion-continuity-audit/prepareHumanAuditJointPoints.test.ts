import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { prepareHumanAuditJointPoints } from "./prepareHumanAuditJointPoints";

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 };

function bone(x: number, y: number, z: number): IAutoMovieResolvedBone {
  return {
    bone: "hips",
    localRotation: IDENTITY,
    worldPosition: { x, y, z },
    worldRotation: IDENTITY,
  };
}

describe("prepareHumanAuditJointPoints", () => {
  test("binds motion.bones(subject) once at preparation and maps resolved bones to worldPosition", () => {
    let bindings: number = 0;
    const motion = {
      end: 2,
      segments: () => [],
      bones(subject: string): (t: number) => IAutoMovieResolvedBones {
        assert.equal(subject, "actor");
        ++bindings;
        return (t: number): IAutoMovieResolvedBones => {
          const arr: (IAutoMovieResolvedBone | undefined)[] = [];
          arr[0] = bone(t, 2 * t, 3 * t);
          arr[2] = bone(-t, 1, 0);
          return arr;
        };
      },
    } satisfies IAutoMovieMotionHumanAuditMotion;

    const pointsAt = prepareHumanAuditJointPoints(motion, "actor");
    assert.equal(bindings, 1);

    const sample = pointsAt(0.5);
    assert.deepEqual(sample[0], { x: 0.5, y: 1, z: 1.5 });
    assert.equal(sample[1], undefined);
    assert.deepEqual(sample[2], { x: -0.5, y: 1, z: 0 });
    pointsAt(1.5);
    assert.equal(bindings, 1);
  });
});
