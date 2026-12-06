import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { prepareAdvance } from "../prepareAdvance";
import { prepareBend } from "./prepareBend";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
const PARENT: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY };
/** The foot, 0.5 m down the shank. */
const POINT: IAutoMovieVector3 = { x: 0, y: -0.5, z: 0 };

function link(position: IAutoMovieVector3): IAutoMovieMotionChain.ILink {
  return {
    link: "link",
    rest: { position, rotation: IDENTITY },
    axes: { flexion: { x: 1, y: 0, z: 0 }, abduction: { x: 0, y: 0, z: 1 }, twist: { x: 0, y: 1, z: 0 } },
    limit: { type: "free" },
  };
}

/** A thigh at the hip and a 0.5 m shank, both straight down at rest. */
const PAIR: readonly [IAutoMovieMotionChain.ILink, IAutoMovieMotionChain.ILink] = [
  link({ x: 0, y: 0, z: 0 }),
  link({ x: 0, y: -0.5, z: 0 }),
];
const thigh = prepareAdvance(PAIR[0].rest);
const shank = prepareAdvance(PAIR[1].rest);

/** The knee and foot the rotations place. */
function place(rotations: readonly IAutoMovieQuaternion[]): { knee: IAutoMovieVector3; foot: IAutoMovieVector3 } {
  const frame: IAutoMovieRigidTransform = shank(thigh(PARENT, rotations[0]!), rotations[1]!);
  return {
    knee: frame.position,
    foot: AutoMovieEngineVector3.add(frame.position, AutoMovieEngineQuaternion.rotateVector(frame.rotation, POINT)),
  };
}

const ROOT: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const TARGET: IAutoMovieVector3 = { x: 0, y: -0.8, z: 0.2 };

describe("prepareBend", () => {
  test("closes the pair on the target with its knee toward the carried bend", () => {
    const bend = prepareBend(PAIR, { x: 0, y: 0, z: 1 }, POINT);
    const rotations = bend([IDENTITY, IDENTITY], PARENT, ROOT, TARGET);
    assert.ok(rotations !== null);
    const { knee, foot } = place(rotations);
    assert.ok(AutoMovieEngineVector3.distance(foot, TARGET) <= 1e-9);
    // The knee sits ahead of the hip-to-target line, on the +Z side.
    const line: IAutoMovieVector3 = AutoMovieEngineVector3.scale(TARGET, 1 / AutoMovieEngineVector3.length(TARGET));
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      knee,
      AutoMovieEngineVector3.scale(line, AutoMovieEngineVector3.dot(knee, line)),
    );
    assert.ok(across.z > 0 && Math.abs(across.x) <= 1e-9);
  });

  test("bends toward a caller's direction over the carried one", () => {
    const bend = prepareBend(PAIR, { x: 0, y: 0, z: 1 }, POINT);
    const rotations = bend([IDENTITY, IDENTITY], PARENT, ROOT, TARGET, { x: 0, y: 0, z: -1 });
    assert.ok(rotations !== null);
    const { knee, foot } = place(rotations);
    assert.ok(AutoMovieEngineVector3.distance(foot, TARGET) <= 1e-9);
    // The knee lies behind the line: (0, -0.8, 0.2) x knee points along +X,
    // where a knee ahead of it would give -X.
    assert.ok(TARGET.y * knee.z - TARGET.z * knee.y > 0);
  });

  test("carries the bend through the parent's turn", () => {
    // A half turn about +Y carries the bend +Z to -Z, behind the line.
    const parent: IAutoMovieRigidTransform = { position: ROOT, rotation: { x: 0, y: 1, z: 0, w: 0 } };
    const bend = prepareBend(PAIR, { x: 0, y: 0, z: 1 }, POINT);
    const rotations = bend([IDENTITY, IDENTITY], parent, ROOT, TARGET);
    assert.ok(rotations !== null);
    const frame: IAutoMovieRigidTransform = shank(thigh(parent, rotations[0]!), rotations[1]!);
    const foot: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(frame.rotation, POINT),
    );
    assert.ok(AutoMovieEngineVector3.distance(foot, TARGET) <= 1e-9);
    assert.ok(TARGET.y * frame.position.z - TARGET.z * frame.position.y > 0);
  });

  test("refuses a bend along the line or a target on the root", () => {
    const bend = prepareBend(PAIR, { x: 0, y: -4, z: 1 }, POINT);
    assert.equal(bend([IDENTITY, IDENTITY], PARENT, ROOT, TARGET), null);
    assert.equal(bend([IDENTITY, IDENTITY], PARENT, ROOT, ROOT, { x: 0, y: 0, z: 1 }), null);
  });
});
