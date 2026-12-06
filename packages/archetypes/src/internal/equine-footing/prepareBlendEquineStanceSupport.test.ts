import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { prepareBlendEquineStanceSupport } from "./prepareBlendEquineStanceSupport";

describe("prepareBlendEquineStanceSupport", (): void => {
  const from: AutoMovieArchetypeFrame.IMotion = {
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    translation: { x: 0, y: 1, z: 0 },
  };
  const to: AutoMovieArchetypeFrame.IMotion = {
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      90,
    ),
    translation: { x: 1, y: 0.5, z: -2 },
  };
  const blend: (share: number) => AutoMovieArchetypeFrame.IMotion =
    prepareBlendEquineStanceSupport(from, to);

  test("moves the translation linearly between the motions", (): void => {
    assert.deepEqual(blend(0).translation, from.translation);
    assert.deepEqual(blend(0.5).translation, { x: 0.5, y: 0.75, z: -1 });
    assert.deepEqual(blend(1).translation, to.translation);
  });

  test("turns the rotation along the shorter arc", (): void => {
    // Halfway from unturned to a quarter turn about up is an eighth turn.
    const half: IAutoMovieQuaternion = blend(0.5).rotation;
    const want: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(45);
    assert.ok(Math.abs(half.y - want.y) < 1e-15 && Math.abs(half.w - want.w) < 1e-15);
    assert.ok(Math.abs(blend(0).rotation.w - 1) < 1e-15);
    assert.ok(Math.abs(blend(1).rotation.y - to.rotation.y) < 1e-15);
  });

  test("keeps equal rotations exactly", (): void => {
    const level: (share: number) => AutoMovieArchetypeFrame.IMotion =
      prepareBlendEquineStanceSupport(from, {
        ...to,
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      });
    for (const share of [0, 0.25, 1])
      assert.deepEqual(level(share).rotation, { x: 0, y: 0, z: 0, w: 1 });
  });
});
