import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createPellArchetype } from "./createPellArchetype";

test("faces the target out of the post's front at half its height and caps it at the top", (): void => {
  for (const seed of [0, 1, 2]) {
    const pell = createPellArchetype({}, seed);
    const { height, diameter } = pell.dimensions;
    assert.ok(height !== undefined && diameter !== undefined);
    const target = pell.affordance("target");
    assert.deepEqual(target.frame.translation, { x: 0, y: height / 2, z: diameter / 2 });
    assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(target.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: 1 }, 1e-12));
    assert.equal(target.depth, height);
    assert.deepEqual(pell.affordance("top").frame.translation, { x: 0, y: height, z: 0 });
    assert.equal(pell.properties.mass, pell.dimensions.mass);
  }
});
