import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ISegment } from "./ISegment";
import { placeConveyorSegment } from "./placeConveyorSegment";

describe("placeConveyorSegment", () => {
  const segment: ISegment = {
    start: 2,
    span: 4,
    origin: { x: 1, y: 0, z: 0 },
    step: { x: 0, y: 4, z: 8 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };

  test("interpolates the station linearly along the segment with unit scale", () => {
    assert.deepEqual(placeConveyorSegment(segment, 3), {
      translation: { x: 1, y: 1, z: 2 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    });
    assert.deepEqual(placeConveyorSegment(segment, 6).translation, { x: 1, y: 4, z: 8 });
  });

  test("returns a fresh rotation", () => {
    const frame = placeConveyorSegment(segment, 2);
    frame.rotation.w = 0;
    assert.equal(segment.rotation.w, 1);
  });
});
