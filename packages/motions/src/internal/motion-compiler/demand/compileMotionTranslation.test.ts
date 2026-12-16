import { AutoMovieCoreQuaternion, AutoMovieCoreRigidTransform } from "@automovie/core";
import type { IAutoMovieQuaternion, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { compileMotionTranslation } from "./compileMotionTranslation";

test("a stationary parent composes orientation once while a moving parent is observed every time", (): void => {
  const yaw: (angle: number) => IAutoMovieQuaternion =
    AutoMovieCoreQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const rotation: IAutoMovieQuaternion = yaw(25);
  let reads: number = 0;
  let parent: IAutoMovieQuaternion = yaw(15);
  const frame: IAutoMovieRigidTransform = {
    position: { x: 1, y: 0, z: 2 },
    get rotation(): IAutoMovieQuaternion { ++reads; return parent; },
  };
  const fixed: ReturnType<typeof compileMotionTranslation> =
    compileMotionTranslation(rotation, { type: "fixed", frame });
  const live: typeof fixed = compileMotionTranslation(rotation, { type: "live" });
  const point: IAutoMovieVector3 = { x: -0, y: 1, z: 2 };
  function check(value: IAutoMovieRigidTransform): void {
    const reference: IAutoMovieRigidTransform = AutoMovieCoreRigidTransform.prepareCompose({
      rotation: parent, position: frame.position,
    })({ rotation, position: point });
    // Same ordered quaternion products and translations, bit for bit.
    for (const axis of ["x", "y", "z"] as const) {
      assert.equal(value.position[axis], reference.position[axis]);
      assert.equal(value.rotation[axis], reference.rotation[axis]);
    }
    assert.equal(value.rotation.w, reference.rotation.w);
  }
  const initial: IAutoMovieRigidTransform = fixed(point, frame);
  check(initial);
  const first: number = reads;
  initial.rotation.w = 0;
  check(fixed(point, frame));
  assert.equal(reads, first);
  for (const angle of [15, 60, -15]) {
    parent = yaw(angle);
    const before: number = reads;
    check(live(point, frame));
    assert.ok(reads > before);
  }
});
