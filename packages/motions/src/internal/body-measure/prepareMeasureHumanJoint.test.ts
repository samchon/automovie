import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareMeasureHumanJoint } from "./prepareMeasureHumanJoint";

test("binds the captured hips and places them at each root heading", () => {
  const rest: (IAutoMovieVector3 | undefined)[] = [];
  rest[AutoMovieEngineBoneIndex.hips] = { x: 1, y: 2, z: 3 };
  rest[AutoMovieEngineBoneIndex.leftUpperArm] = { x: 0.5, y: 1, z: 0 };
  const hips = prepareMeasureHumanJoint({ rest });
  const shoulder = prepareMeasureHumanJoint({ rest }, "leftUpperArm");

  rest[AutoMovieEngineBoneIndex.hips] = { x: 0, y: 0, z: 0 };
  const root: IAutoMovieVector3 = { x: 4, y: -1, z: 8 };
  assert.deepEqual(hips({ root, yaw: 0, pitch: 0, roll: 0 }), {
    x: 5,
    y: 1,
    z: 11,
  });
  assert.deepEqual(shoulder({ root, yaw: 0, pitch: 0, roll: 0 }), {
    x: 4.5,
    y: 0,
    z: 8,
  });

  const turned = hips({ root, yaw: 90, pitch: 0, roll: 0 });
  assert.ok(Math.abs(turned.x - 7) < 1e-12);
  assert.ok(Math.abs(turned.y - 1) < 1e-12);
  assert.ok(Math.abs(turned.z - 7) < 1e-12);
});
