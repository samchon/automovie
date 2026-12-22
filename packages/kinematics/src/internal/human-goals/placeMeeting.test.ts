import { nclose, vclose } from "@automovie/config";
import { AutoMovieGeometryBoneIndex as Index, AutoMovieGeometryQuaternion as Q } from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IRig } from "../performance/retainedRigs";
import type { IGoalContext } from "./IGoalContext";
import { placeMeeting } from "./placeMeeting";

const IDENTITY = Q.identity();
const YAW_180 = { x: 0, y: 1, z: 0, w: 0 };
const precision = 1e-12;

const rig: IRig = {
  parents: new Map(),
  sites: new Map([
    ["palmRight", { bone: "rightHand", frame: { position: { x: 0, y: 0, z: 0.04 }, rotation: IDENTITY } }],
  ]),
};

/** A body whose right arm hangs from a shoulder at 1.4 m over hips at 0.9 m. */
function actor(id: string, root: Frame, upper: number, lower: number): Reader.ISubject {
  const bones: IAutoMovieResolvedBone[] = [];
  for (const [bone, x, y] of [
    ["hips", 0, 0.9], ["rightUpperArm", 0, 1.4], ["rightLowerArm", 0, 1.4 - upper], ["rightHand", 0, 1.4 - upper - lower],
  ] as const) bones[Index[bone]] = { bone, worldPosition: { x, y, z: 0 }, localRotation: IDENTITY, worldRotation: IDENTITY };
  return { id, root, bones, frames: [], motion: null, placement: null, clinical: null, polygon: null,
    velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null, surfaces: [], bindings: [] };
}

const roles = [
  { name: "initiator", subject: "a", side: "right" as const },
  { name: "responder", subject: "b", side: "right" as const },
] as const;

function context(a: Reader.ISubject, b: Reader.ISubject): IGoalContext {
  return {
    actors: new Set(["a", "b"]), rigs: new Map([["a", rig], ["b", rig]]),
    props: { declarations: [], sites: new Map() }, terminal: 2,
    base: (id) => (id === "a" ? a : b), declarations: new Map(), driven: new Map(),
  };
}

test("placeMeeting divides the way between the shoulders by both reaches and keeps the declared height at any distance", () => {
  // Reaches of 0.6 m and 0.3 m to the palm.
  for (const distance of [0.3, 0.6, 5]) {
    const met = placeMeeting(context(
      actor("a", { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY }, 0.3, 0.26),
      actor("b", { position: { x: 0, y: 0.2, z: distance }, rotation: YAW_180 }, 0.14, 0.12),
    ), 1, { height: "hip", facing: "partner" }, roles[0], roles[1]);
    assert.ok(met);
    assert.ok(vclose(met[0].position, { x: 0, y: 1, z: distance * 2 / 3 }, precision));
    // Each palm faces the other participant.
    assert.ok(nclose(Q.rotateVector(met[1], { x: 0, y: 1, z: 0 }).z, 1, precision));
    assert.ok(nclose(Q.rotateVector(met[2], { x: 0, y: 1, z: 0 }).z, -1, precision));
  }
});

test("placeMeeting has no place for one shoulder over the other", () => {
  assert.equal(placeMeeting(context(
    actor("a", { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY }, 0.3, 0.26),
    actor("b", { position: { x: 0, y: 1, z: 0 }, rotation: IDENTITY }, 0.3, 0.26),
  ), 1, { height: "hip", facing: "partner" }, roles[0], roles[1]), undefined);
});
