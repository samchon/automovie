import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieTransform } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareLeanEquinePitch } from "./prepareLeanEquinePitch";

const PLACEMENT: IAutoMovieTransform = {
  translation: { x: 0, y: 0, z: 1 },
  rotation: AutoMovieEngineQuaternion.identity(),
  scale: { x: 1, y: 1, z: 1 },
};

describe("prepareLeanEquinePitch", (): void => {
  const lean = prepareLeanEquinePitch();

  test("keeps an upright placement", (): void => {
    assert.equal(lean(PLACEMENT, 0), PLACEMENT);
  });

  test("leans the body forward about its origin by the degrees", (): void => {
    const leaned: IAutoMovieTransform = lean(PLACEMENT, 30);
    assert.ok(vclose(leaned.translation, PLACEMENT.translation, 1e-12));
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(leaned.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: Math.cos(Math.PI / 6), z: Math.sin(Math.PI / 6) }, 1e-12));
  });
});
