import type { IAutoMovieCompiledShotSource, IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareActorPose } from "./prepareActorPose";

const REST: IAutoMovieTransform = {
  translation: { x: 1, y: 2, z: 3 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

function shot(id: string): IAutoMovieCompiledShotSource {
  return {
    shot: { id, duration: 2, performances: [], objectMotions: [] },
    motions: [],
    models: [{ id: "m", skeleton: null }],
    scene: { nodes: [{ id: "hero", model: "m", motion: null, pose: { skeleton: "rig", root: null, joints: [{}, {}] }, transform: REST }] },
  } as unknown as IAutoMovieCompiledShotSource;
}

describe("prepareActorPose", (): void => {
  test("summarizes the found actor's root and joint count", (): void => {
    const read = prepareActorPose(new Map([["one", shot("one")]]), "hero", undefined);
    assert.deepEqual(read(1), { shot: "one", actor: "hero", held: true, rootX: 1, rootY: 2, rootZ: 3, jointCount: 2 });
  });

  test("passes the shot choice to the actor search", (): void => {
    const shots = new Map([["one", shot("one")], ["two", shot("two")]]);
    assert.equal(prepareActorPose(shots, "hero", "two")(0).shot, "two");
    assert.throws(() => prepareActorPose(shots, "hero", undefined), /appears in multiple compiled shots/);
  });
});
