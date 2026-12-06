import type { IAutoMovieClip, IAutoMovieCompiledShotSource } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IShotObjects } from "./IShotObjects";
import { prepareShotObjects } from "./prepareShotObjects";

function shotOf(objectMotions: IAutoMovieClip[]): IAutoMovieCompiledShotSource {
  return { shot: { id: "s", objectMotions } } as unknown as IAutoMovieCompiledShotSource;
}

describe("prepareShotObjects", (): void => {
  test("a shot without object motion has no keys and reads empty rows", (): void => {
    const objects: IShotObjects = prepareShotObjects(shotOf([]));
    assert.deepEqual(objects.keys, []);
    assert.deepEqual(objects.project([])(0), []);
  });

  test("a sequence that fails to prepare refuses on read, not on binding", (): void => {
    const objects: IShotObjects = prepareShotObjects(shotOf([null as unknown as IAutoMovieClip]));
    assert.deepEqual(objects.keys, []);
    const read = objects.project([0]);
    assert.throws(() => read(0));
    assert.throws(() => read(1));
  });
});
