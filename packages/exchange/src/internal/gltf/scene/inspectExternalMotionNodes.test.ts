import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { inspectExternalMotionNodes } from "./inspectExternalMotionNodes";

describe("inspectExternalMotionNodes", (): void => {
  test("emits identity defaults and normalizes admitted local quaternions without composing a parent", (): void => {
    assert.deepEqual(
      inspectExternalMotionNodes(
        [{ name: "", translation: [1, 2, 3], rotation: [0, 1.00005, 0, 0], scale: [2, 3, 4] }, { name: "Hips" }],
        [1, undefined],
      ),
      [
        {
          id: "node_0",
          index: 0,
          name: null,
          parent: "node_1",
          transform: {
            translation: { x: 1, y: 2, z: 3 },
            rotation: { x: 0, y: 1, z: 0, w: 0 },
            scale: { x: 2, y: 3, z: 4 },
          },
        },
        {
          id: "node_1",
          index: 1,
          name: "Hips",
          parent: null,
          transform: {
            translation: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
        },
      ],
    );
  });

  test("admits a mirrored scale only as positive components and a rotation within 1e-4 of unit length", (): void => {
    assert.throws((): ReturnType<typeof inspectExternalMotionNodes> => inspectExternalMotionNodes([{ scale: [1, 0, 1] }], []), {
      message: "nodes[0].scale must contain only positive values.",
    });
    assert.throws((): ReturnType<typeof inspectExternalMotionNodes> => inspectExternalMotionNodes([{ scale: [1, -1, 1] }], []), {
      message: "nodes[0].scale must contain only positive values.",
    });
    assert.throws((): ReturnType<typeof inspectExternalMotionNodes> => inspectExternalMotionNodes([{ rotation: [0, 1.0002, 0, 0] }], []), {
      message: "nodes[0].rotation must be a unit quaternion.",
    });
    assert.throws((): ReturnType<typeof inspectExternalMotionNodes> => inspectExternalMotionNodes([{ rotation: [0, 0, 0, 0] }], []), {
      message: "nodes[0].rotation must be a unit quaternion.",
    });
  });

  test("refuses a matrix transform and a name that is not a string", (): void => {
    assert.throws((): ReturnType<typeof inspectExternalMotionNodes> => inspectExternalMotionNodes([{ matrix: [] }], []), {
      message:
        "nodes[0].matrix is unsupported by the glTF motion interpretation profile; declare translation, rotation, and scale explicitly.",
    });
    assert.throws((): ReturnType<typeof inspectExternalMotionNodes> => inspectExternalMotionNodes([{}, { name: 4 }], []), { message: "nodes[1].name must be a string." });
    assert.throws((): ReturnType<typeof inspectExternalMotionNodes> => inspectExternalMotionNodes([{ translation: [0, 0] }], []), {
      message: "nodes[0].translation must contain exactly 3 numbers.",
    });
  });
});
