import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { translatedGrip } from "./translatedGrip";

describe("translatedGrip", () => {
  test("moves the grip by the point's displacement and keeps its rotation", () => {
    const rotation = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };
    const moved = translatedGrip(
      { position: { x: 1, y: 1, z: 1 }, rotation },
      { x: 0, y: 2, z: 0 },
      { x: 0.5, y: 2, z: -1 },
    );
    assert.deepEqual(moved.position, { x: 1.5, y: 1, z: 0 });
    assert.equal(moved.rotation, rotation);
  });

  test("returns to the start when moved back", () => {
    const frame = { position: { x: 0.25, y: -1, z: 4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    const a = { x: 0.5, y: 0, z: 0.25 };
    const b = { x: -0.75, y: 1.5, z: 0 };
    assert.deepEqual(translatedGrip(translatedGrip(frame, a, b), b, a).position, frame.position);
  });
});
