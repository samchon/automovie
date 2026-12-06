import type { IAutoMovieCompiledShotSource, IAutoMovieGeometryActorReader, IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareActorSpatialReader } from "./prepareActorSpatialReader";

const REST: IAutoMovieTransform = {
  translation: { x: 1, y: 2, z: 3 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: { x: 1, y: 1, z: 1 },
};

describe("prepareActorSpatialReader", (): void => {
  test("a held actor in a shot without object motion reads its rest placement", (): void => {
    const node = { id: "hero", motion: null, pose: null, transform: REST };
    const compiled = {
      shot: { id: "s", duration: 2, performances: [], objectMotions: [] },
      motions: [],
    } as unknown as IAutoMovieCompiledShotSource;
    const actor = { compiled, node, model: { skeleton: null } } as unknown as IAutoMovieGeometryActorReader.ICompiledActor;
    const reader = prepareActorSpatialReader(actor);
    assert.equal(reader.held, true);
    const sample: IAutoMovieGeometryActorReader.ISpatialSample = reader.sample(1);
    assert.deepEqual(sample.nodeTransform, REST);
    assert.deepEqual(sample.position, REST.translation);
    assert.throws(() => reader.sample(3), /outside shot "s"/);
  });
});
