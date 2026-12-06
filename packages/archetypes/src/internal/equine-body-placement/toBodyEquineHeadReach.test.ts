import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IEquineHeadReachBars } from "./IEquineHeadReachBars";
import { toBodyEquineHeadReach } from "./toBodyEquineHeadReach";

function bars(yaw: number): IEquineHeadReachBars {
  const identity = AutoMovieEngineQuaternion.identity();
  return { root: { x: 0, y: 1, z: 0 }, neck: identity, poll: { x: 0, y: 1.6, z: 0.4 }, head: identity, muzzle: 0.5, body: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(yaw) };
}

describe("toBodyEquineHeadReach", (): void => {
  test("undoes the body's turn from its rest", (): void => {
    // A body yawed a quarter turn faces +X; its forward is the rest's +Z.
    assert.ok(vclose(toBodyEquineHeadReach(bars(90), { x: 1, y: 0, z: 0 }), { x: 0, y: 0, z: 1 }, 1e-12));
  });

  test("keeps a vector when the body is at rest", (): void => {
    const vector: IAutoMovieVector3 = { x: 0.2, y: -0.4, z: 0.9 };
    assert.ok(vclose(toBodyEquineHeadReach(bars(0), vector), vector, 1e-15));
  });
});
