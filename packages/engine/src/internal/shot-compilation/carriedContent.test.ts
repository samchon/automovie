import type { IAutoMovieMotion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { carriedContent } from "./carriedContent";

function motion(...keyframes: { joints: string[]; root: boolean; expression: boolean }[]): IAutoMovieMotion {
  return {
    keyframes: keyframes.map((k) => ({
      pose: { joints: k.joints.map((bone) => ({ bone })), root: k.root ? { x: 0, y: 0, z: 0 } : null },
      expression: k.expression ? {} : null,
    })),
  } as unknown as IAutoMovieMotion;
}

describe("carriedContent", (): void => {
  test("no motion carries nothing", (): void => {
    assert.deepEqual(carriedContent(null, "fullBody", false), { bones: new Set(), expression: false, root: false });
  });

  test("keeps only the region's bones", (): void => {
    const m = motion({ joints: ["head", "hips", "jaw"], root: false, expression: false });
    assert.deepEqual([...carriedContent(m, "head", false).bones], ["head", "jaw"]);
  });

  test("a root is carried unlayered, or layered by a lower or full body region", (): void => {
    const m = motion({ joints: [], root: true, expression: false });
    assert.equal(carriedContent(m, "head", false).root, true);
    assert.equal(carriedContent(m, "head", true).root, false);
    assert.equal(carriedContent(m, "lowerBody", true).root, true);
    assert.equal(carriedContent(m, "fullBody", true).root, true);
  });

  test("an expression is carried only by the face region", (): void => {
    const m = motion({ joints: [], root: false, expression: true });
    assert.equal(carriedContent(m, "face", true).expression, true);
    assert.equal(carriedContent(m, "head", true).expression, false);
  });
});
