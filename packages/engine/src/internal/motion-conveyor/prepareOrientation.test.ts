import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { prepareOrientation } from "./prepareOrientation";

describe("prepareOrientation", () => {
  test("keeps a level orientation at identity", () => {
    const orient = prepareOrientation({ type: "level" });
    assert.deepEqual(orient({ x: 0, y: 3, z: 4 }, 5), { x: 0, y: 0, z: 0, w: 1 });
  });

  test("turns local +Z onto the tangent and local +X onto the axis", () => {
    const orient = prepareOrientation({ type: "tangent", axis: { x: 1, y: 0, z: 0 } });
    for (const [step, span] of [[{ x: 0, y: 0, z: 2 }, 2], [{ x: 0, y: 2, z: 0 }, 2], [{ x: 0, y: 3, z: -4 }, 5]] as const) {
      const rotation = orient(step, span);
      const tangent = { x: step.x / span, y: step.y / span, z: step.z / span };
      assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(rotation, { x: 0, y: 0, z: 1 }), tangent, 1e-15));
      assert.ok(vclose(AutoMovieEngineQuaternion.rotateVector(rotation, { x: 1, y: 0, z: 0 }), { x: 1, y: 0, z: 0 }, 1e-15));
      // Y = Z × X keeps the frame right-handed.
      const y = AutoMovieEngineQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 });
      assert.ok(vclose(y, { x: 0, y: tangent.z, z: -tangent.y }, 1e-15));
    }
  });
});
