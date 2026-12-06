import type { IAutoMovieQuaternion } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { prepareLink } from "./prepareLink";

const s: number = Math.SQRT1_2;
const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const quarterZ: IAutoMovieQuaternion = { x: 0, y: 0, z: s, w: s };

describe("prepareLink", () => {
  test("places its frame at the parent's turned rest offset, turned by rest then articulation", () => {
    const link = prepareLink({
      link: "l",
      rest: { position: { x: 1, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 2 * s, w: 2 * s } },
      limit: { type: "free" },
    });
    const frame = link.child({ position: { x: 0, y: 5, z: 0 }, rotation: quarterZ }, quarterZ);
    // The parent's quarter turn carries the offset onto +y; three quarter
    // turns about +z compose the frame.
    assert.ok(vclose(frame.position, { x: 0, y: 6, z: 0 }, 1e-15));
    assert.ok(qclose(frame.rotation, { x: 0, y: 0, z: Math.sin((3 * Math.PI) / 4), w: Math.cos((3 * Math.PI) / 4) }, 1e-15));
    // The rest rotation is stored normalized.
    assert.ok(qclose(link.rest.rotation, quarterZ, 1e-15));
  });

  test("spins its articulation by a world turn about its own origin, within its limit", () => {
    const parent = { position: { x: 0, y: 0, z: 0 }, rotation: quarterZ };
    const free = prepareLink({ link: "f", rest: { position: { x: 0, y: 0, z: 0 }, rotation: quarterZ }, limit: { type: "free" } });
    const spun = free.spun(parent, identity, { x: s, y: 0, z: 0, w: s });
    // The frame after the spin is the world turn times the frame before it.
    const before = free.child(parent, identity).rotation;
    const after = free.child(parent, spun).rotation;
    const expected = {
      x: s * before.x + s * before.w,
      y: s * before.y - s * before.z,
      z: s * before.z + s * before.y,
      w: s * before.w - s * before.x,
    };
    assert.ok(qclose(after, expected, 1e-12));
    const cone = prepareLink({
      link: "c",
      rest: { position: { x: 0, y: 0, z: 0 }, rotation: identity },
      limit: { type: "cone", swing: 20, twist: { min: -180, max: 180 } },
    });
    const held = cone.spun({ position: { x: 0, y: 0, z: 0 }, rotation: identity }, identity, quarterZ);
    assert.ok(nclose((2 * Math.acos(held.w) * 180) / Math.PI, 20, 1e-9));
  });

  test("names a hinge only for a clinical limit that flexes alone, about its flexion axis", () => {
    const rest = { position: { x: 0, y: 0, z: 0 }, rotation: identity };
    const axes = { flexion: { x: 0, y: 0, z: 1 }, abduction: { x: 0, y: 1, z: 0 }, twist: { x: 1, y: 0, z: 0 } };
    const hinge = prepareLink({
      link: "h",
      rest,
      axes,
      limit: { type: "clinical", constraint: { flexion: { min: 0, max: 145 }, abduction: null, twist: null } },
    });
    assert.deepEqual(hinge.hinge, { x: 0, y: 0, z: 1 });
    assert.ok(nclose(hinge.reach, 145, 1e-12));
    const ball = prepareLink({
      link: "b",
      rest,
      axes,
      limit: { type: "clinical", constraint: { flexion: { min: 0, max: 145 }, abduction: null, twist: { min: -5, max: 5 } } },
    });
    assert.equal(ball.hinge, null);
  });
});
