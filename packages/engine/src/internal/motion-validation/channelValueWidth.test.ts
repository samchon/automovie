import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { channelValueWidth } from "./channelValueWidth";

describe("channelValueWidth", (): void => {
  test("node transform paths have the glTF component counts", (): void => {
    assert.deepEqual(
      (["translation", "rotation", "scale"] as const).map((path) =>
        channelValueWidth({ kind: "node", node: "n", path }),
      ),
      [3, 4, 3],
    );
  });

  test("morph weights fix no width", (): void => {
    assert.equal(
      channelValueWidth({ kind: "node", node: "n", path: "weights" }),
      undefined,
    );
  });

  test("pointer value types read their component count", (): void => {
    assert.deepEqual(
      (["scalar", "vec2", "vec3", "vec4", "quaternion"] as const).map(
        (valueType) =>
          channelValueWidth({ kind: "pointer", pointer: "/p", valueType }),
      ),
      [1, 2, 3, 4, 4],
    );
  });
});
