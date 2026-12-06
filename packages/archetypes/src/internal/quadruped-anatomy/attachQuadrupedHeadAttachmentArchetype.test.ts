import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { attachQuadrupedHeadAttachmentArchetype } from "./attachQuadrupedHeadAttachmentArchetype";

/** A level head half a metre long, its capsule 0.1 m in radius. */
const HEAD = { poll: { x: 0, y: 1, z: 0 }, nose: { x: 0, y: 1, z: 0.5 }, headRadius: 0.1 };

describe("attachQuadrupedHeadAttachmentArchetype", (): void => {
  test("keeps a root whose whole section already lies inside the head", (): void => {
    const hint = { x: 0.03, y: 1.04, z: 0.2 };
    const root = attachQuadrupedHeadAttachmentArchetype(HEAD, hint, 0.02);
    assert.deepEqual(root, hint);
    assert.notEqual(root, hint);
  });

  test("pulls an outside root toward the axis until its section fits", (): void => {
    const root = attachQuadrupedHeadAttachmentArchetype(HEAD, { x: 0, y: 1.3, z: 0.2 }, 0.02);
    assert.ok(Math.abs(root.y - 1.08) < 1e-15);
    assert.equal(root.x, 0);
    assert.equal(root.z, 0.2);
  });

  test("puts a root as wide as the head on the axis's nearest point", (): void => {
    // Beyond the nose, the nearest axis point is the nose itself.
    assert.deepEqual(attachQuadrupedHeadAttachmentArchetype(HEAD, { x: 0, y: 1.2, z: 0.9 }, 0.1), HEAD.nose);
  });

  test("refuses a root wider than the head and a head without length", (): void => {
    assert.throws((): unknown => attachQuadrupedHeadAttachmentArchetype(HEAD, HEAD.poll, 0.2), RangeError);
    assert.throws((): unknown => attachQuadrupedHeadAttachmentArchetype(HEAD, HEAD.poll, 0), RangeError);
    assert.throws((): unknown => attachQuadrupedHeadAttachmentArchetype({ ...HEAD, nose: HEAD.poll }, HEAD.poll, 0.05), RangeError);
  });
});
