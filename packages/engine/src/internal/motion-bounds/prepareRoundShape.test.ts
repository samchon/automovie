import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { roundMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import { prepareRoundShape } from "./prepareRoundShape";

const rotation = { x: 0, y: 0, z: 0, w: 1 };
function plain(v: readonly { numerator: bigint; denominator: bigint }[] | undefined): number[] | undefined {
  return v?.map((p) => roundMotionKeyFraction(p));
}

describe("prepareRoundShape", () => {
  test("keeps a sphere's local centre and radius with no axis", () => {
    const sphere = prepareRoundShape({ id: "s", kind: "sphere", material: "solid", radius: 0.5, transform: { position: { x: 1, y: 2, z: 3 }, rotation } }, "a");
    assert.ok(sphere.success);
    assert.deepEqual(plain(sphere.value.offset), [1, 2, 3]);
    assert.equal(sphere.value.tip, undefined);
    assert.equal(roundMotionKeyFraction(sphere.value.radius), 0.5);
  });

  test("places a capsule's axis ends half a length either side of its centre along local y", () => {
    const capsule = prepareRoundShape({ id: "c", kind: "capsule", material: "solid", radius: 0.25, halfLength: 0.75, transform: { position: { x: 1, y: 2, z: 3 }, rotation } }, "b");
    assert.ok(capsule.success);
    assert.deepEqual(plain(capsule.value.offset), [1, 1.25, 3]);
    assert.deepEqual(plain(capsule.value.tip), [1, 2.75, 3]);
    // A quarter turn about z sends local y to -x.
    const turned = prepareRoundShape({ id: "c", kind: "capsule", material: "solid", radius: 0.25, halfLength: 1, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 1 } } }, "b");
    assert.ok(turned.success);
    assert.deepEqual(plain(turned.value.tip), [-1, 0, 0]);
    assert.deepEqual(plain(turned.value.offset), [1, 0, 0]);
  });

  test("reads a zero half-length capsule as a sphere", () => {
    const point = prepareRoundShape({ id: "c", kind: "capsule", material: "solid", radius: 1, halfLength: 0, transform: { position: { x: 0, y: 0, z: 0 }, rotation } }, "a");
    assert.ok(point.success && point.value.tip === undefined);
  });

  test("refuses the radius, the centre, the half-length and the rotation in that order, under its own name", () => {
    const base = { id: "c", kind: "capsule" as const, material: "solid" as const, radius: 1, halfLength: 1, transform: { position: { x: 0, y: 0, z: 0 }, rotation } };
    const axes = [
      prepareRoundShape({ ...base, radius: 0, halfLength: -1 }, "a"),
      prepareRoundShape({ ...base, radius: Infinity }, "a"),
      prepareRoundShape({ ...base, halfLength: -1, transform: { position: { x: Infinity, y: 0, z: 0 }, rotation } }, "b"),
      prepareRoundShape({ ...base, halfLength: Infinity }, "b"),
      prepareRoundShape({ ...base, transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 0 } } }, "a"),
    ].map((result) => (result.success ? null : result.axis));
    assert.deepEqual(axes, ["a.radius", "a.radius", "b.transform.position", "b.halfLength", "a.transform.rotation"]);
  });
});
