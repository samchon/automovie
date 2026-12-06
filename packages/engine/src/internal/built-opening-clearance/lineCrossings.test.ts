import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { lineCrossings } from "./lineCrossings";

test("returns the travel along the step at which each edge is crossed", () => {
  const square = [{ x: 2, y: -1 }, { x: 4, y: -1 }, { x: 4, y: 1 }, { x: 2, y: 1 }];
  // From the origin stepping +X by 1 m per unit travel, the near face is at 2 and the far at 4.
  assert.deepEqual(lineCrossings({ x: 0, y: 0 }, { x: 1, y: 0 }, square).sort((a, b) => a - b), [2, 4]);
  // Half-metre steps double the travel.
  assert.deepEqual(lineCrossings({ x: 0, y: 0 }, { x: 0.5, y: 0 }, square).sort((a, b) => a - b), [4, 8]);
});

test("skips parallel edges and edges the line passes outside", () => {
  const segment = [{ x: 0, y: 1 }, { x: 5, y: 1 }];
  assert.deepEqual(lineCrossings({ x: 0, y: 0 }, { x: 1, y: 0 }, segment), []);
  assert.deepEqual(lineCrossings({ x: 0, y: 0 }, { x: 0, y: 1 }, [{ x: 1, y: 1 }, { x: 2, y: 1 }]), []);
});
