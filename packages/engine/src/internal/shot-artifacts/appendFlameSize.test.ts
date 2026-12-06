import type { IAutoMovieFlameCue } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { appendFlameSize } from "./appendFlameSize";

function size(value: IAutoMovieFlameCue["size"]): string[] {
  const out = new AutoMovieEngineViolationCollector();
  appendFlameSize(value, "$s", out);
  return out.items.map(({ path }) => path);
}

describe("appendFlameSize", (): void => {
  test("positive small flames, embers and open fires pass", (): void => {
    assert.deepEqual(size({ kind: "small", height: 0.03, radius: 0.005 }), []);
    assert.deepEqual(size({ kind: "ember", radius: 0.01 }), []);
    // 32 kW on 0.5 m: 0.235 × 32^(2/5) − 1.02 × 0.5 = 0.43 m.
    assert.deepEqual(size({ kind: "open", heatRelease: 32, diameter: 0.5 }), []);
  });

  test("each nonpositive dimension is refused at its own path", (): void => {
    assert.deepEqual(size({ kind: "small", height: 0, radius: -1 }), ["$s.height", "$s.radius"]);
    assert.deepEqual(size({ kind: "ember", radius: 0 }), ["$s.radius"]);
  });

  test("an open fire under 0.04 m is refused at its diameter", (): void => {
    assert.deepEqual(size({ kind: "open", heatRelease: 1, diameter: 0.039 }), ["$s.diameter"]);
    assert.deepEqual(size({ kind: "open", heatRelease: 1, diameter: 0.04 }), []);
  });

  test("a nonpositive Heskestad height is refused at the heat release", (): void => {
    // 1 kW on 0.5 m: 0.235 − 0.51 < 0.
    assert.deepEqual(size({ kind: "open", heatRelease: 1, diameter: 0.5 }), ["$s.heatRelease"]);
  });

  test("a nonpositive heat release is refused once, not again for its height", (): void => {
    assert.deepEqual(size({ kind: "open", heatRelease: 0, diameter: 0.5 }), ["$s.heatRelease"]);
  });
});
