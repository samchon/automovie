import type { IAutoMovieGeometryActorReader, IAutoMovieGeometrySelector, IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareActorSelector } from "./prepareActorSelector";

const REST: IAutoMovieTransform = {
  translation: { x: 1, y: 2, z: 3 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

const SPATIAL: IAutoMovieGeometryActorReader.ISpatialSample = {
  pose: { skeleton: "rig", root: null, joints: [] },
  position: { x: 4, y: 5, z: 6 },
  nodeTransform: REST,
  poseRoot: null,
};

function actorOf(skeleton: null): IAutoMovieGeometryActorReader.ICompiledActor {
  return { model: { skeleton } } as unknown as IAutoMovieGeometryActorReader.ICompiledActor;
}

describe("prepareActorSelector", (): void => {
  test("a selector without a bone reads the spatial position", (): void => {
    const selector = { kind: "actor", actor: "hero" } as Extract<IAutoMovieGeometrySelector, { kind: "actor" }>;
    assert.equal(prepareActorSelector(selector, actorOf(null))(SPATIAL), SPATIAL.position);
  });

  test("a bone on an unrigged actor binds and refuses when read", (): void => {
    const selector = { kind: "actor", actor: "hero", bone: "head" } as Extract<IAutoMovieGeometrySelector, { kind: "actor" }>;
    const read = prepareActorSelector(selector, actorOf(null));
    assert.throws(() => read(SPATIAL), /Actor "hero" has no skeleton, so bone "head" cannot resolve\./);
  });
});
