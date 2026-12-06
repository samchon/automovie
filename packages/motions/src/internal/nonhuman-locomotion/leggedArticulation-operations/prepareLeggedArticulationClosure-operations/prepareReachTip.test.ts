import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { prepareAdvance } from "../prepareAdvance";
import { prepareReachTip } from "./prepareReachTip";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const PARENT: IAutoMovieRigidTransform = { position: { x: 0, y: 1, z: 0 }, rotation: IDENTITY };
/** A sole turned 30 degrees about +X. */
const SOLE: IAutoMovieQuaternion = { x: Math.sin(Math.PI / 12), y: 0, z: 0, w: Math.cos(Math.PI / 12) };

function link(position: IAutoMovieVector3, rotation: IAutoMovieQuaternion = IDENTITY): IAutoMovieMotionChain.ILink {
  return {
    link: "link",
    rest: { position, rotation },
    axes: { flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 0, y: 0, z: 1 }, twist: { x: 0, y: 1, z: 0 } },
    limit: { type: "free" },
  };
}

/** A hip, a 0.5 m thigh and a 0.5 m shank whose ankle carries a turned rest. */
const CHAIN: IAutoMovieMotionChain.ILink[] = [
  link({ x: 0, y: 0, z: 0 }),
  link({ x: 0, y: -0.5, z: 0 }),
  link({ x: 0, y: -0.5, z: 0 }, { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }),
];
const advances = CHAIN.map((each) => prepareAdvance(each.rest));

/** The world frame of each link under the rotations. */
function frames(rotations: readonly IAutoMovieQuaternion[]): IAutoMovieRigidTransform[] {
  const out: IAutoMovieRigidTransform[] = [];
  let frame: IAutoMovieRigidTransform = PARENT;
  for (const [j, advance] of advances.entries()) out.push((frame = advance(frame, rotations[j]!)));
  return out;
}

function same(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): boolean {
  return Math.abs(Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w) - 1) <= 1e-12;
}

describe("prepareReachTip", () => {
  test("puts the tip's joint on its point and the tip at its world rotation", () => {
    const reach = prepareReachTip(CHAIN, { x: 0, y: 0, z: 1 });
    const tip: IAutoMovieVector3 = { x: 0, y: 0.2, z: 0.3 };
    const placed = frames(reach(PARENT, [IDENTITY, IDENTITY, IDENTITY], tip, SOLE));
    assert.ok(AutoMovieEngineVector3.distance(placed[2]!.position, tip) <= 1e-9);
    assert.ok(same(placed[2]!.rotation, SOLE));
    // The knee bends toward the carried +Z side.
    assert.ok(placed[1]!.position.z > 0);
  });

  test("bends toward a guide's own direction", () => {
    const reach = prepareReachTip(CHAIN, { x: 0, y: 0, z: 1 });
    const tip: IAutoMovieVector3 = { x: 0, y: 0.2, z: 0 };
    const placed = frames(
      reach(PARENT, [IDENTITY, IDENTITY, IDENTITY], tip, SOLE, { bend: { x: 0, y: 0, z: -1 }, distal: undefined }),
    );
    assert.ok(AutoMovieEngineVector3.distance(placed[2]!.position, tip) <= 1e-9);
    assert.ok(placed[1]!.position.z < 0);
  });

  test("keeps the pair's guides when no bend plane exists and still sets the tip", () => {
    // The side along the vertical line names no plane.
    const reach = prepareReachTip(CHAIN, { x: 0, y: 1, z: 0 });
    const guides: IAutoMovieQuaternion[] = [SOLE, IDENTITY, IDENTITY];
    const rotations = reach(PARENT, guides, { x: 0, y: 0.5, z: 0 }, IDENTITY);
    assert.deepEqual(rotations.slice(0, 2), guides.slice(0, 2));
    assert.ok(same(frames(rotations)[2]!.rotation, IDENTITY));
  });
});
