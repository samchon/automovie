import { AutoMovieEngineVector3 } from "@automovie/engine";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IArm } from "./IArm";
import { prepareBent } from "./prepareBent";

describe("prepareBent", () => {
  const arm: IArm = { shoulder: { x: 0, y: 0, z: 0 }, upper: 0.3, lower: 0.4, outward: { x: 1, y: 0, z: 0 }, palm: undefined as never, radius: 0.04 };
  const bent = prepareBent(arm);

  test("places the elbow on the 3-4-5 triangle toward the pole's side", () => {
    assert.ok(vclose(bent({ x: 0.5, y: 0, z: 0 }, { x: 0.2, y: 1, z: 0 }), { x: 0.18, y: 0.24, z: 0 }, 1e-9));
  });

  test("keeps both links' lengths for any reachable wrist", () => {
    const wrist = { x: 0.2, y: -0.3, z: 0.25 };
    const elbow = bent(wrist, { x: 0, y: 0, z: 1 });
    assert.ok(Math.abs(AutoMovieEngineVector3.distance(elbow, arm.shoulder) - 0.3) < 1e-9);
    assert.ok(Math.abs(AutoMovieEngineVector3.distance(elbow, wrist) - 0.4) < 1e-9);
  });
});
