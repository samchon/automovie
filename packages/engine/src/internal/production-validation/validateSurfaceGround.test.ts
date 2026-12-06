import type { IAutoMovieSurface } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { validateSurfaceGround } from "./validateSurfaceGround";

const paths = (surface: object): string[] => {
  const out = new AutoMovieEngineViolationCollector();
  validateSurfaceGround(surface as IAutoMovieSurface, "$s", out);
  return out.items.map((item) => item.path);
};

const flat = { kind: "constant", height: 0 };
const anchor = { x: 0, y: 0, z: 0 };

describe("validateSurfaceGround", (): void => {
  test("admits a height rule alone, an anchor alone or an anchored ramp", (): void => {
    assert.deepEqual(paths({ height: flat }), []);
    assert.deepEqual(paths({ anchor }), []);
    assert.deepEqual(paths({ anchor, rampTo: { x: 1, y: 0.5, z: 0 } }), []);
  });

  test("a height rule beside an anchor or a ramp states the ground twice", (): void => {
    assert.deepEqual(paths({ height: flat, anchor }), ["$s.height"]);
    assert.deepEqual(paths({ height: flat, rampTo: { x: 1, y: 0, z: 0 } }), ["$s.height"]);
  });

  test("a surface without a height rule or an anchor has no ground", (): void => {
    assert.deepEqual(paths({}), ["$s.height"]);
    assert.deepEqual(paths({ rampTo: null }), ["$s.height"]);
  });

  test("a ramp needs an XZ axis longer than the 1e-9 squared floor", (): void => {
    // Only the height differs, so the ramp has no horizontal axis.
    assert.deepEqual(paths({ anchor, rampTo: { x: 0, y: 1, z: 0 } }), ["$s.rampTo"]);
    // 1e-5 squared is 1e-10, below the floor; 1e-4 squared is 1e-8, above it.
    assert.deepEqual(paths({ anchor, rampTo: { x: 1e-5, y: 0, z: 0 } }), ["$s.rampTo"]);
    assert.deepEqual(paths({ anchor, rampTo: { x: 1e-4, y: 0, z: 0 } }), []);
  });
});
