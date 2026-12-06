import type { IAutoMovieActorWorldFrame } from "@automovie/interface";

import { assert, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareCameraLocal } from "../../camera-projection/prepareCameraLocal";
import { prepareActorPointInModelSpace } from "../../actor-synthesis/prepareActorPointInModelSpace";
import { prepareLocalPoint } from "./prepareLocalPoint";

for (const [name, prepare] of [
  ["rigid frame", prepareLocalPoint],
  ["camera frame", prepareCameraLocal],
  ["actor frame", prepareActorPointInModelSpace],
] as const) {
  test(`${name} retains the prepared inverse and reads the current origin`, () => {
    const frame: IAutoMovieActorWorldFrame = {
      position: { x: 5, y: 6, z: 7 },
      rotation: { x: 0, y: 1, z: 0, w: 0 },
      facingDeg: 180,
    };
    const world = { x: 10, y: 20, z: 30 };
    const read = prepare(frame);
    const first = read(world);
    assert.deepEqual(first, { x: -5, y: 14, z: -23 });

    first.x = 999;
    frame.rotation.y = 0;
    frame.rotation.w = 1;
    frame.position = { x: 8, y: -2, z: 4 };

    assert.deepEqual(read(world), { x: -2, y: 22, z: -26 });
    assert.deepEqual(world, { x: 10, y: 20, z: 30 });
    assert.equal(first.x, 999);
  });
}
