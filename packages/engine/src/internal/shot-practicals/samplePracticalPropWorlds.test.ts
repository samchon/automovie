import type {
  IAutoMovieClip,
  IAutoMovieSceneNode,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { samplePracticalPropWorlds } from "./samplePracticalPropWorlds";

interface ICountedProp {
  prop: IAutoMovieSceneNode;
  reads: { translation: number };
}

/** A prop at x = 10 whose staged translation counts its reads. */
function prop(): ICountedProp {
  const reads: ICountedProp["reads"] = { translation: 0 };
  const transform: IAutoMovieTransform = {
    get translation(): IAutoMovieVector3 {
      ++reads.translation;
      return { x: 10, y: 0, z: 0 };
    },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
  return {
    reads,
    prop: { id: "torch", model: "m", transform, motion: null, pose: null },
  };
}

/** Scale x grows linearly from 1 at 0 s to 3 at 1 s. */
const SCALE: IAutoMovieClip = {
  id: "scale",
  name: null,
  duration: 1,
  loop: "none",
  tracks: [
    {
      channel: { kind: "node", node: "torch", path: "scale" },
      times: [0, 1],
      values: [1, 1, 1, 3, 1, 1],
      interpolation: "linear",
    },
  ],
};

describe("samplePracticalPropWorlds", (): void => {
  test("a keyed channel overlays the staged transform; the others stay staged", (): void => {
    const counted: ICountedProp = prop();
    const worlds: IAutoMovieTransform[] = samplePracticalPropWorlds(
      counted.prop,
      [SCALE],
      [0, 0.5, 1],
    );
    assert.deepEqual(
      worlds.map((world: IAutoMovieTransform): number => world.scale.x),
      [1, 2, 3],
    );
    for (const world of worlds) {
      assert.deepEqual(world.translation, { x: 10, y: 0, z: 0 });
      assert.equal(world.rotation, counted.prop.transform.rotation);
    }
  });

  test("samples each requested second exactly once", (): void => {
    const counted: ICountedProp = prop();
    samplePracticalPropWorlds(counted.prop, [SCALE], [0, 0.25, 0.5, 0.75, 1]);
    assert.equal(counted.reads.translation, 5);
  });

  test("a static prop keeps its staged transform at every second without sampling", (): void => {
    const counted: ICountedProp = prop();
    const worlds: IAutoMovieTransform[] = samplePracticalPropWorlds(
      counted.prop,
      [],
      [0, 1],
    );
    assert.equal(worlds.length, 2);
    for (const world of worlds) assert.equal(world, counted.prop.transform);
    assert.equal(counted.reads.translation, 0);
  });
});
