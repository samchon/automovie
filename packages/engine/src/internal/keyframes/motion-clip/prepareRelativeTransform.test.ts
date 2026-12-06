import type { IAutoMovieQuaternion } from "@automovie/interface";

import { qclose } from "../../../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareRelativeTransform } from "./prepareRelativeTransform";

// A quarter turn about +Y carries +Z to +X.
const QUARTER: IAutoMovieQuaternion = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

describe("prepareRelativeTransform", () => {
  const relative = prepareRelativeTransform({ position: { x: 1, y: 2, z: 3 }, rotation: QUARTER });

  test("reads the parent itself as the identity", () => {
    const local = relative({ position: { x: 1, y: 2, z: 3 }, rotation: QUARTER });
    assert.ok(vclose(local.position, { x: 0, y: 0, z: 0 }, 1e-15));
    assert.ok(qclose(local.rotation, { x: 0, y: 0, z: 0, w: 1 }, 1e-15));
  });

  test("expresses a world offset in the parent's turned axes", () => {
    // One metre along world +X is the parent's +Z: its quarter turn carries +Z to +X.
    const local = relative({ position: { x: 2, y: 2, z: 3 }, rotation: { x: 0, y: 0, z: 0, w: 1 } });
    assert.ok(vclose(local.position, { x: 0, y: 0, z: 1 }, 1e-15), JSON.stringify(local.position));
    assert.ok(qclose(local.rotation, { x: 0, y: -Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }, 1e-15));
  });
});
