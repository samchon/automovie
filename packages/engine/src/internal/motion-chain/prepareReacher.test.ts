import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { prepareLink } from "./prepareLink";
import { prepareReacher } from "./prepareReacher";
import { prepareSegments } from "./prepareSegments";

const s: number = Math.SQRT1_2;
const identity = { x: 0, y: 0, z: 0, w: 1 };
const quarterZ = { x: 0, y: 0, z: s, w: s };
const links = [
  { x: 0, y: 1, z: 0 },
  { x: 2, y: 0, z: 0 },
].map((position, i) => prepareLink({ link: `l${i}`, rest: { position, rotation: identity }, limit: { type: "free" } }));
const reacher = prepareReacher(links, prepareSegments(links, { x: 1, y: 0, z: 0 }));
const goal = { parent: { position: { x: 0, y: 0, z: 0 }, rotation: identity }, target: { x: 0, y: 4, z: 0 } };

describe("prepareReacher", () => {
  test("sums the segment lengths and chains the frames root to tip", () => {
    assert.equal(reacher.total, 3);
    const frames = reacher.frames(goal, [quarterZ, identity]);
    assert.ok(vclose(frames[0]!.position, { x: 0, y: 1, z: 0 }, 1e-15));
    // The root's quarter turn carries the 2 m segment onto +y.
    assert.ok(vclose(frames[1]!.position, { x: 0, y: 3, z: 0 }, 1e-15));
    const joints = reacher.joints(frames);
    assert.equal(joints.length, 3);
    assert.ok(vclose(joints[2]!, { x: 0, y: 4, z: 0 }, 1e-15));
  });

  test("reports the posture as it is, with its miss in metres", () => {
    const rotations = [quarterZ, identity];
    const result = reacher.unchanged(goal, rotations);
    assert.equal(result.rotations, rotations);
    // A rounded SQRT1_2 squares to half plus an ulp: each coordinate of the
    // 3 m reach keeps a few ulps of it.
    assert.ok(nclose(result.residual, 0, 4e-15));
    assert.ok(nclose(reacher.unchanged(goal, [identity, identity]).residual, Math.hypot(3, 3), 1e-15));
  });

  test("reads the degrees between the tip's attitude and an asked one", () => {
    assert.ok(nclose(reacher.turn(goal, [quarterZ, identity], { x: 0, y: 0, z: 0, w: 2 }), 90, 1e-9));
    assert.ok(nclose(reacher.turn(goal, [quarterZ, identity], quarterZ), 0, 1e-5));
  });
});
