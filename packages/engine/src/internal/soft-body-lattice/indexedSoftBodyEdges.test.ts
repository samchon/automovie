import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { indexedSoftBodyEdges } from "./indexedSoftBodyEdges";

test("binds each indexed edge once, at its first vertex, by its order", () => {
  assert.deepEqual(
    indexedSoftBodyEdges(4, [
      { vertices: [0, 2], length: 2 },
      { vertices: [1, 2], length: 1 },
      { vertices: [0, 3], length: 0.5 },
    ]),
    [
      [
        { at: 0, slot: 0, other: 2, rest: 2, family: 0 },
        { at: 0, slot: 2, other: 3, rest: 0.5, family: 0 },
      ],
      [{ at: 0, slot: 1, other: 2, rest: 1, family: 0 }],
      [],
      [],
    ],
  );
});
