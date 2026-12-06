import type { IAutoMovieResolvedBone, IAutoMovieResolvedBones, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IDigitLink } from "./IDigitLink";
import { prepareSoftTarget } from "./prepareSoftTarget";

function link(bone: IDigitLink["bone"], index: number): IDigitLink {
  return { bone, index, from: 0, to: 0, constraint: null };
}

function at(bone: IAutoMovieResolvedBone["bone"], x: number): IAutoMovieResolvedBone {
  const identity = { x: 0, y: 0, z: 0, w: 1 };
  return { bone, localRotation: identity, worldPosition: { x, y: 0, z: 0 }, worldRotation: identity };
}

// Joints at x = 0, 3 and 5 with a tip of 1: links 3, 2 and 1 reach 6.
const LINKS: IDigitLink[] = [link("leftIndexProximal", 0), link("leftIndexIntermediate", 1), link("leftIndexDistal", 2)];
const POSED: IAutoMovieResolvedBones = [at("leftIndexProximal", 0), at("leftIndexIntermediate", 3), at("leftIndexDistal", 5)];
const R: number = Math.PI / 180;

// The flattest bend, k = left (reach - left) / (2 reach) R^2, is 5 * 1 / 12 R^2 at the second joint.
function width(rate: number): number {
  return Math.min(6, 1 / (4 * ((5 * 1) / 12) * R * R * rate * rate));
}

describe("prepareSoftTarget", () => {
  test("keeps a target inside the soft radius", () => {
    const target: IAutoMovieVector3 = { x: 5, y: 0, z: 0 };
    assert.equal(prepareSoftTarget(LINKS, 1, 100)(POSED)(target), target);
  });

  test("eases a target beyond the soft radius toward full reach along its direction", () => {
    const w: number = width(100);
    const eased = prepareSoftTarget(LINKS, 1, 100)(POSED)({ x: 0, y: 10, z: 0 });
    const expected: number = 6 - w * Math.exp(-(10 - (6 - w)) / w);
    assert.ok(Math.abs(eased.x) <= 1e-12 && Math.abs(eased.z) <= 1e-12);
    assert.ok(Math.abs(eased.y - expected) <= 1e-12);
    assert.ok(eased.y < 6 && eased.y > 6 - w);
  });

  test("softens the whole reach when the rate is slow", () => {
    // The width caps at the reach, so even a near target eases.
    const eased = prepareSoftTarget(LINKS, 1, 1)(POSED)({ x: 1, y: 0, z: 0 });
    assert.ok(Math.abs(eased.x - (6 - 6 * Math.exp(-1 / 6))) <= 1e-12);
  });

  test("keeps a target at the root and every target of a single-link digit", () => {
    const root: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    assert.equal(prepareSoftTarget(LINKS, 1, 1)(POSED)(root), root);
    const far: IAutoMovieVector3 = { x: 99, y: 0, z: 0 };
    assert.equal(prepareSoftTarget([LINKS[0]!], 1, 1)(POSED)(far), far);
  });

  test("refuses a digit bone missing from the pose", () => {
    assert.throws(() => prepareSoftTarget(LINKS, 1, 1)([POSED[0]!]), /A digit fit cannot resolve leftIndexIntermediate/);
  });
});
