import { AutoMovieEngineBoneIndex } from "@automovie/engine";

import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";

import { anglesOf } from "./anglesOf";

describe("anglesOf", () => {
  test("indexes each joint's flexion, abduction and twist by bone slot, a neutral (null) angle at zero", () => {
    const angles = anglesOf([
      { bone: "leftIndexProximal", flexion: 40, abduction: -5, twist: null },
      { bone: "rightThumbDistal", flexion: null, abduction: null, twist: 12 },
    ]);
    assert.deepEqual(angles[AutoMovieEngineBoneIndex.leftIndexProximal], { x: 40, y: -5, z: 0 });
    assert.deepEqual(angles[AutoMovieEngineBoneIndex.rightThumbDistal], { x: 0, y: 0, z: 12 });
    assert.equal(angles.filter((angle) => angle !== undefined).length, 2);
  });

  test("lets a later joint of the same bone replace an earlier one", () => {
    const angles = anglesOf([
      { bone: "leftIndexDistal", flexion: 10, abduction: null, twist: null },
      { bone: "leftIndexDistal", flexion: 20, abduction: null, twist: null },
    ]);
    assert.deepEqual(angles[AutoMovieEngineBoneIndex.leftIndexDistal], { x: 20, y: 0, z: 0 });
  });
});
