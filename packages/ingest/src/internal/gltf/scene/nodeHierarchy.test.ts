import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { inspectExternalModelHierarchy } from "./inspectExternalModelHierarchy";
import { inspectExternalMotionNodes } from "./inspectExternalMotionNodes";

describe("glTF node admission", (): void => {
  test("preserves source addresses even when roots follow their descendants", (): void => {
    const parents: Array<number | undefined> = inspectExternalModelHierarchy(
      [{}, { children: [0] }, {}, { children: [1] }],
    );
    assert.deepEqual(Array.from(parents), [1, 3, undefined, undefined]);
  });

  test("distinguishes repeated, multiply parented and cyclic links", (): void => {
    assert.throws(
      () => inspectExternalModelHierarchy([{ children: [1, 1] }, {}]),
      /nodes\[0\].children repeats node 1/u,
    );
    assert.throws(
      () => inspectExternalModelHierarchy([{ children: [2] }, { children: [2] }, {}]),
      /nodes\[2\] has multiple parents 0 and 1/u,
    );
    assert.throws(
      () => inspectExternalModelHierarchy([{ children: [1] }, { children: [0] }]),
      /belongs to a parent cycle/u,
    );
  });

  test("emits identity defaults and normalizes admitted local quaternions without composing a parent", (): void => {
    assert.deepEqual(
      inspectExternalMotionNodes(
        [{ name: "", translation: [1, 2, 3], rotation: [0, 1.00005, 0, 0], scale: [2, 3, 4] }, {}],
        [1, undefined],
      ),
      [
        {
          id: "node_0", index: 0, name: null, parent: "node_1",
          transform: {
            translation: { x: 1, y: 2, z: 3 },
            rotation: { x: 0, y: 1, z: 0, w: 0 },
            scale: { x: 2, y: 3, z: 4 },
          },
        },
        {
          id: "node_1", index: 1, name: null, parent: null,
          transform: {
            translation: { x: 0, y: 0, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
            scale: { x: 1, y: 1, z: 1 },
          },
        },
      ],
    );
    assert.throws(() => inspectExternalMotionNodes([{ scale: [1, 0, 1] }], []), /scale.*positive/u);
    assert.throws(() => inspectExternalMotionNodes([{ rotation: [0, 1.0002, 0, 0] }], []), /unit quaternion/u);
  });
});
