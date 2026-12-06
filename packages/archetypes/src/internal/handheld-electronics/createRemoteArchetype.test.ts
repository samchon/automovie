import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createRemoteArchetype } from "./createRemoteArchetype";

describe("createRemoteArchetype", (): void => {
  test("puts the button on the front face three quarters up the case", (): void => {
    for (const seed of [0, 1, 2]) {
      const remote = createRemoteArchetype({}, seed);
      const y = archetypeExtent(remote, "y");
      const z = archetypeExtent(remote, "z");
      const button = remote.affordance("button");
      near(button.frame.translation, { x: 0, y: 0.75 * y.size, z: z.high });
      near(AutoMovieEngineQuaternion.rotateVector(button.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: 1 });
    }
  });

  test("holds the case by its rear grip and bottom pinch", (): void => {
    const remote = createRemoteArchetype({ height: 0.14, thickness: 0.015 }, 4);
    near(remote.affordance("grip").frame.translation, { x: 0, y: 0.4 * 0.14, z: 0 });
    near(remote.affordance("pinch").frame.translation, { x: 0, y: 0.02, z: 0 });
    assert.equal(remote.affordance("pinch").aperture, 0.015);
  });
});

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(vclose(actual, expected, 1e-12), `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`);
}
