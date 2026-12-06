import type {
  IAutoMovieCamera,
  IAutoMovieScene,
  IAutoMovieSceneNode,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { canonicalOriginTransform } from "../../../../../tooling/test-runner/src/support/engine/canonicalOriginTransform";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { scenePlacements } from "./scenePlacements";

function at(translation: IAutoMovieVector3): IAutoMovieTransform {
  return { ...canonicalOriginTransform(), translation };
}

function camera(
  id: string,
  transform: IAutoMovieTransform,
): IAutoMovieCamera {
  return {
    id,
    transform,
    fovY: 50,
    near: 0.5,
    far: 100,
    depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 100 },
  };
}

function node(id: string, transform: IAutoMovieTransform): IAutoMovieSceneNode {
  return { id, transform, model: "prop", motion: null, pose: null };
}

void test("borrows translations, gives a shared id to the node and owns each map", (): void => {
  const overview: IAutoMovieVector3 = { x: 0, y: 4, z: 8 };
  const subject: IAutoMovieVector3 = { x: 2, y: 1, z: -3 };
  const prop: IAutoMovieVector3 = { x: -1, y: 0, z: 6 };
  // Ownership admission rejects a repeated id. This private table still gives
  // its node the same precedence as the staged camera target lookup.
  const scene: IAutoMovieScene = {
    id: "placements",
    name: null,
    cameras: [
      camera("overview", at(overview)),
      camera("shared", at({ x: 7, y: 4, z: 5 })),
    ],
    nodes: [node("shared", at(subject)), node("prop", at(prop))],
    lights: [],
  };

  const first: Map<string, IAutoMovieVector3> = scenePlacements(scene);
  assert.deepEqual([...first.keys()], ["overview", "shared", "prop"]);
  assert.equal(first.get("overview"), overview);
  assert.equal(first.get("shared"), subject);
  assert.equal(first.get("prop"), prop);

  first.delete("shared");
  first.set("overview", { x: 9, y: 9, z: 9 });
  const second: Map<string, IAutoMovieVector3> = scenePlacements(scene);
  assert.notEqual(second, first);
  assert.equal(second.get("shared"), subject);
  assert.equal(second.get("overview"), overview);
});
