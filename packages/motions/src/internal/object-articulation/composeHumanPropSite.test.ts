import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { qclose } from "../../../../../test/src/support/numeric/qclose";
import { vclose } from "../../../../../test/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";

import { composeHumanPropSite } from "./composeHumanPropSite";

describe("composeHumanPropSite", () => {
  test("rotates the site's local translation into world coordinates and composes unit rotations", () => {
    const quarterY = AutoMovieEngineQuaternion.fromAxisAngle({ x: 0, y: 1, z: 0 }, Math.PI / 2);
    const quarterX = AutoMovieEngineQuaternion.fromAxisAngle({ x: 1, y: 0, z: 0 }, Math.PI / 2);

    const site = composeHumanPropSite(
      { position: { x: 2, y: 1, z: -3 }, rotation: quarterY },
      { x: 0, y: 0.5, z: 0.4 },
      quarterX,
    );

    // Rotating (0, 0.5, 0.4) by +90 deg around +Y gives (0.4, 0.5, 0).
    assert.ok(vclose(site.position, { x: 2.4, y: 1.5, z: -3 }, 1e-12));
    assert.ok(
      qclose(
        site.rotation,
        AutoMovieEngineQuaternion.multiply(quarterY, quarterX),
        1e-12,
      ),
    );
  });
});
