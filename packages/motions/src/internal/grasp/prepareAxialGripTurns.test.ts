import { AutoMovieCoreQuaternion } from "@automovie/core";
import type {
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanHand,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { ORIGIN } from "../reference-frames/ORIGIN";
import { prepareAxialGripTurns } from "./prepareAxialGripTurns";

test("only coaxial shapes leave the same grip at each turn of one tilt", (): void => {
  const axis = { x: 0, y: 1, z: 0 };
  function capsule(transform: IAutoMovieRigidTransform): IAutoMoviePhysicalShape {
    return {
      id: "bar", kind: "capsule", material: "glass", radius: 0.02,
      halfLength: 0.07, transform,
    };
  }
  function count(extra: IAutoMoviePhysicalShape): number {
    const target: IAutoMovieMotionHumanGrasp.ITarget = {
      point: ORIGIN.position, axis, approach: { x: 0, y: 0, z: 1 },
      width: 0.04, grip: "power",
      colliders: [capsule(ORIGIN), extra].map((shape) => ({ shape, frame: ORIGIN })),
    };
    const group: Map<IAutoMovieMotionHumanHand.IWrist, IAutoMovieMotionHumanHand.IWrist> = new Map();
    const at: ReturnType<typeof prepareAxialGripTurns> = prepareAxialGripTurns(
      target,
      (turn: number) => (tilt: number): IAutoMovieMotionHumanHand.IWrist => ({
        point: { x: 0, y: tilt, z: 0 },
        rotation: AutoMovieCoreQuaternion.prepareAxisAngle(axis)(turn),
      }),
      group,
    );
    const closures: Set<IAutoMovieMotionHumanHand.IWrist> = new Set();
    for (const angle of [0, 90, 180, 270])
      for (const tilt of [0, 15]) {
        const wrist: IAutoMovieMotionHumanHand.IWrist = at(angle)(tilt);
        const first: IAutoMovieMotionHumanHand.IWrist = group.get(wrist) ?? wrist;
        assert.equal(first.point.y, tilt);
        closures.add(first);
      }
    return closures.size;
  }
  assert.equal(count(capsule(ORIGIN)), 2);
  assert.equal(count({
    id: "tip", kind: "sphere", material: "glass", radius: 0.01,
    transform: { ...ORIGIN, position: { x: 0, y: 0.1, z: 0 } },
  }), 2);
  assert.equal(count(capsule({ ...ORIGIN, position: { x: 0.001, y: 0, z: 0 } })), 8);
  assert.equal(count(capsule({
    ...ORIGIN,
    rotation: AutoMovieCoreQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90),
  })), 8);
});
