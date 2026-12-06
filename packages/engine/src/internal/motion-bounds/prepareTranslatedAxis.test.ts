import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { roundMotionKeyFraction, toMotionKeyFraction } from "../exact-polynomials/motionKeyFraction";
import type { FractionVector } from "./FractionVector";
import type { IRoundShape } from "./IRoundShape";
import { prepareTranslatedAxis } from "./prepareTranslatedAxis";
import { vector } from "./vector";

const plain = (v: FractionVector): number[] => v.map((p) => roundMotionKeyFraction(p));
const at = (t: number): FractionVector | undefined => (t < 0 ? undefined : vector({ x: t, y: 0, z: 0 }));
const QUARTER_TURN_Z = { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 };

describe("prepareTranslatedAxis", () => {
  test("has no axis for a sphere without a tip", () => {
    const sphere: IRoundShape = { offset: vector({ x: 0, y: 0, z: 0 }), radius: toMotionKeyFraction(0.5) };
    assert.equal(prepareTranslatedAxis(sphere, QUARTER_TURN_Z, at), undefined);
  });

  test("runs the rotated offset-to-tip span from the translated start", () => {
    // The capsule spans +2 x locally; a quarter turn about z points it along +y.
    const capsule: IRoundShape = {
      offset: vector({ x: 1, y: 0, z: 0 }),
      tip: vector({ x: 3, y: 0, z: 0 }),
      radius: toMotionKeyFraction(0.25),
    };
    const read = prepareTranslatedAxis(capsule, QUARTER_TURN_Z, at)!;
    const axis = read(4)!;
    assert.deepEqual(plain(axis.start), [4, 0, 0]);
    assert.deepEqual(plain(axis.end), [4, 2, 0]);
  });

  test("reads no axis where the start path has no point", () => {
    const capsule: IRoundShape = {
      offset: vector({ x: 0, y: 0, z: 0 }),
      tip: vector({ x: 0, y: 1, z: 0 }),
      radius: toMotionKeyFraction(0.25),
    };
    assert.equal(prepareTranslatedAxis(capsule, { x: 0, y: 0, z: 0, w: 1 }, at)!(-1), undefined);
  });
});
