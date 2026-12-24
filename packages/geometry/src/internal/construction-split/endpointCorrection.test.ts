import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { endpointCorrection } from "./endpointCorrection";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";

describe("endpointCorrection", () => {
  // The paraboloid z = u^2 at its origin: normal +z, normal curvature 2 along u.
  const host: IAutoMovieSolidSurface.IJet = {
    p: [0, 0, 0],
    u: [1, 0, 0],
    v: [0, 1, 0],
    uu: [0, 0, 2],
    uv: [0, 0, 0],
    vv: [0, 0, 0],
  };

  test("moves the acceleration's normal component onto the host's along the tangent", () => {
    // Seam plane xz: only e2 carries normal, so the correction is (0, 2 - 0.5).
    assert.deepEqual(endpointCorrection(host, [1, 0], [1, 0, 0], [0, 0, 1], [0, 0.5]), [0, 1.5]);
  });

  test("reads zero across a tangent the host does not bend along", () => {
    // The tangent (seam-plane coordinates on e1 = +y) runs along v, where the host is flat.
    assert.deepEqual(endpointCorrection(host, [1, 0], [0, 1, 0], [0, 0, 1], [0, 0]), [0, 0]);
  });

  test("takes the least displacement in a tilted seam plane", () => {
    // e2 = (0, 0.6, 0.8) carries normal 0.8: d = 2.5 e2 has normal component 2.
    const correction = endpointCorrection(host, [1, 0], [1, 0, 0], [0, 0.6, 0.8], [0, 0]);
    assert.ok(correction !== null && correction[0] === 0 && Math.abs(correction[1] - 2.5) < 1e-15);
  });

  test("reads null for a degenerate host or a seam plane without normal reach", () => {
    assert.equal(endpointCorrection({ ...host, v: [2, 0, 0] }, [1, 0], [1, 0, 0], [0, 0, 1], [0, 0]), null);
    assert.equal(endpointCorrection(host, [1, 0], [1, 0, 0], [0, 1, 0], [0, 0]), null);
  });
});
