import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { cumulativeLengths } from "./cumulativeLengths";

test("accumulates spatial leg lengths from zero", () => {
  assert.deepEqual(
    cumulativeLengths([
      { x: 0, y: 0, z: 0 },
      { x: 3, y: 4, z: 0 },
      { x: 3, y: 4, z: 0 },
      { x: 3, y: 4, z: 2 },
    ]),
    [0, 5, 5, 7],
  );
  assert.deepEqual(cumulativeLengths([{ x: 9, y: 9, z: 9 }]), [0]);
});
