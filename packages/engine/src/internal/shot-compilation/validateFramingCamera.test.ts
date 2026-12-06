import type { IAutoMovieCamera, IAutoMovieEnginePerformShotGateContext } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateFramingCamera } from "./validateFramingCamera";

function check(fovY: number): [unknown, unknown][] {
  const items: [unknown, unknown][] = [];
  const context = {
    out: { push: (_: unknown, path: unknown, __: unknown, value: unknown): void => void items.push([path, value]) },
  } as unknown as IAutoMovieEnginePerformShotGateContext;
  validateFramingCamera(context, { id: "cam", fovY } as IAutoMovieCamera, "$cam");
  return items;
}

describe("validateFramingCamera", (): void => {
  test("a field of view strictly inside (0, 180) frames", (): void => {
    assert.deepEqual(check(1e-6), []);
    assert.deepEqual(check(179.9), []);
  });

  test("a closed bound is refused", (): void => {
    assert.deepEqual(check(0), [["$cam.fovY", 0]]);
    assert.deepEqual(check(180), [["$cam.fovY", 180]]);
  });
});
