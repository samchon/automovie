import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { directionQuadrupedAttachments } from "./directionQuadrupedAttachments";

describe("directionQuadrupedAttachments", (): void => {
  test("reads a bar's lean from straight down toward +Z", (): void => {
    const from = { x: 0.2, y: 1, z: 0 };
    assert.equal(directionQuadrupedAttachments(from, { x: 0.2, y: 0, z: 0 }), 0);
    assert.equal(directionQuadrupedAttachments(from, { x: 0.2, y: 0, z: 1 }), Math.PI / 4);
    assert.equal(directionQuadrupedAttachments(from, { x: 0.2, y: 0, z: -1 }), -Math.PI / 4);
    assert.equal(directionQuadrupedAttachments(from, { x: 0.2, y: 1, z: 1 }), Math.PI / 2);
  });

  test("ignores the lateral offset outside the sagittal plane", (): void => {
    assert.equal(
      directionQuadrupedAttachments({ x: 0, y: 1, z: 0 }, { x: 5, y: 0, z: 1 }),
      directionQuadrupedAttachments({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }),
    );
  });
});
