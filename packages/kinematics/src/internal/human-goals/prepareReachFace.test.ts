import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryDefaultJointAxes,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryTransform as Transform,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform as Frame,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IRig } from "../performance/retainedRigs";
import { prepareReachFace } from "./prepareReachFace";

const idRot = { x: 0, y: 0, z: 0, w: 1 };
const frame = (x: number, y: number, z: number, rotation = idRot): Frame => ({ position: { x, y, z }, rotation });

function subject(id: string): Reader.ISubject {
  const bones: IAutoMovieResolvedBone[] = [];
  bones[Index.head] = { bone: "head", worldPosition: { x: 0, y: 1.6, z: 0 }, localRotation: idRot, worldRotation: idRot };
  bones[Index.rightUpperArm] = { bone: "rightUpperArm", worldPosition: { x: -0.2, y: 1.4, z: 0 }, localRotation: idRot, worldRotation: idRot };
  bones[Index.rightLowerArm] = { bone: "rightLowerArm", worldPosition: { x: -0.2, y: 1.1, z: 0 }, localRotation: idRot, worldRotation: idRot };
  bones[Index.rightHand] = { bone: "rightHand", worldPosition: { x: -0.2, y: 0.85, z: 0.1 }, localRotation: idRot, worldRotation: idRot };
  return {
    id, root: frame(0, 0, 0), bones, motion: null, placement: null, frames: [], clinical: null, polygon: null,
    velocity: null, angularVelocity: null, limbs: [], travel: [], layers: [], coverage: null, surfaces: [], bindings: [],
  };
}

const row: Reader.IAction = {
  performer: "a", action: "drink", program: "handToFace",
  occurrence: { root: "drink", path: [], iterations: [] }, role: null, overlay: null,
  entry: 0, interval: { start: 0, end: 4 }, entryBase: "standing", exitBase: "standing",
  defaults: [], variations: [], requested: undefined, decisive: 1, events: [],
  instants: [
    { name: "start", filmSecond: 0 },
    { name: "ready", filmSecond: 1 },
    { name: "relax", filmSecond: 3 },
    { name: "end", filmSecond: 4 },
  ],
};

test("a posed fingertip meets a point of the face and leaves its three turns about that point open", () => {
  const actor = subject("a");
  const bones = [...actor.bones!];
  bones[Index.rightIndexDistal] = {
    bone: "rightIndexDistal", worldPosition: { x: -0.2, y: 0.75, z: 0.1 },
    localRotation: idRot, worldRotation: idRot,
  };
  const owner = { ...actor, bones };
  const rig: IRig = {
    skeleton: { id: "s", bones: [{
      bone: "rightLowerArm", parent: "rightUpperArm", constraint: null,
      axes: AutoMovieGeometryDefaultJointAxes,
      rest: { translation: { x: 0, y: -0.3, z: 0 }, rotation: idRot, scale: { x: 1, y: 1, z: 1 } },
    }] },
    parents: new Map([["head", null]]),
    sites: new Map([
      ["indexTipRight", { bone: "rightIndexDistal", frame: frame(0, -0.02, 0) }],
      ["mouth", { bone: "head", frame: frame(0, 0, 0.1) }],
      ["forehead", { bone: "head", frame: frame(0, 0, 0.1, { x: 1, y: 0, z: 0, w: 0 }) }],
      ["crown", { bone: "head", frame: frame(0, 1, 0) }],
    ]),
  };
  const bind = (region: "mouth" | "forehead" | "crown") => prepareReachFace({
    actors: new Set(["a"]), rigs: new Map([["a", rig]]), terminal: 4, driven: new Map(),
    declarations: new Map(), base: () => owner, props: { declarations: [], sites: new Map() },
  }, row, { side: "right", region, surface: "indexTip", bearing: true, oppose: false, start: "ready" });
  const fingertip = { x: 0, y: -0.12, z: 0 };
  // The crown is out of the arm's reach. The law states the place, and the body answers whether it gets there.
  for (const [region, place] of [["mouth", { x: 0, y: 1.6, z: 0.1 }], ["forehead", { x: 0, y: 1.6, z: 0.1 }],
    ["crown", { x: 0, y: 2.6, z: 0 }]] as const) {
    const result = bind(region);
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    const { arm } = result.value;
    const at = arm.at({ filmSecond: 2 }, owner);
    assert.ok(at.success && at.value?.rotation);
    assert.ok(vclose(Rigid.preparePoint({ position: at.value.point, rotation: at.value.rotation })(fingertip), place, 1e-12));
    const [free] = arm.terms!({ filmSecond: 2 })!.free;
    assert.ok(free && free.share === 1);
    // Any two attitudes of the finger on a point differ by turns about three lines through it.
    assert.equal(free.motions.length, 3);
    for (const { type, point, least, most } of free.motions) {
      assert.equal(type, "turn");
      assert.ok(vclose(point, fingertip, 1e-12));
      assert.deepEqual([least, most], [-180, 180]);
    }
    const [a, b, c] = free.motions.map(({ axis }) => axis);
    assert.ok(nclose(Math.abs(V.dot(V.cross(a!, b!), c!)), 1, 1e-12));
  }
});

test("prepareReachFace brings a held vessel lip to the mouth and refuses missing holds or regions", () => {
  const rig: IRig = {
    skeleton: { id: "s", bones: [] },
    parents: new Map([["rightHand", "rightLowerArm"], ["head", null]]),
    sites: new Map([
      ["gripRight", { bone: "rightHand", frame: frame(0, 0, 0) }],
      ["palmRight", { bone: "rightHand", frame: frame(0, 0, 0) }],
      ["mouth", { bone: "head", frame: frame(0, 0, 0.1) }],
    ]),
  };
  const context: IGoalContext = {
    actors: new Set(["a"]),
    rigs: new Map([["a", rig]]),
    terminal: 4,
    driven: new Map(),
    declarations: new Map([["mug", { id: "mug", points: {}, frame: frame(0, 0, 0) }]]),
    custody: [{
      prop: "mug", carrier: "a", site: "gripRight", bone: "rightHand", moving: false,
      frame: frame(0, 0, 0), interval: { start: 0, end: 4 },
    }],
    base: (id) => (id === "a" ? subject("a") : undefined),
    props: {
      declarations: [],
      sites: new Map([["mug", new Map([["rim", frame(0, 0.05, 0.04)]])]]),
      participants: new Map([["mug", {
        subject: "mug", frame: frame(0, 0, 0), points: {},
        affordances: [{ id: "rim", kind: "surface", extent: null, frame: Transform.identity() }],
      }]]),
    },
  };
  const held = prepareReachFace(context, row, {
    side: "right", region: "mouth", surface: "grip", bearing: false, oppose: false, prop: "mug", start: "ready", end: "relax",
  });
  assert.ok(held.success);
  const atMouth = held.value.arm.at({ filmSecond: 2 }, subject("a"));
  assert.ok(atMouth.success && atMouth.value);
  // Mouth is at (0, 1.6, 0.1); lip offset is (0, 0.05, 0.04) -> wrist at (0, 1.55, 0.06).
  assert.ok(vclose(atMouth.value.point, { x: 0, y: 1.55, z: 0.06 }, 1e-12));

  // Bare-hand cover creates a bearing contact on the face region.
  const bare = prepareReachFace(context, row, {
    side: "right", region: "mouth", surface: "palm", bearing: true, oppose: false, start: "ready", end: "relax",
  });
  assert.ok(bare.success);
  assert.equal(bare.value.contacts.length, 1);
  assert.equal(bare.value.contacts[0]!.kind, "bear");

  // Missing hold or unknown region are refused honestly.
  assert.equal(prepareReachFace({ ...context, custody: [] }, row, {
    side: "right", region: "mouth", surface: "grip", bearing: false, oppose: false, prop: "mug", start: "ready", end: "relax",
  }).success, false);
  assert.equal(prepareReachFace(context, row, {
    side: "right", region: "forehead", surface: "palm", bearing: true, oppose: false, start: "ready", end: "relax",
  }).success, false);

  // Working site is resolved from declared affordance `direction` metadata without literal site names.
  const declaredContext: IGoalContext = {
    ...context,
    props: {
      declarations: [],
      sites: new Map([["mug", new Map([["spout", frame(0, 0.06, 0.03)]])]]),
      participants: new Map([["mug", {
        subject: "mug", frame: frame(0, 0, 0), points: {},
        affordances: [{ id: "spout", kind: "socket", direction: "along", extent: null, frame: Transform.identity() }],
      }]]),
    },
  };
  const declared = prepareReachFace(declaredContext, row, {
    side: "right", region: "mouth", surface: "grip", bearing: false, oppose: false, prop: "mug", start: "ready", end: "relax",
  });
  assert.ok(declared.success);
  const atSpout = declared.value.arm.at({ filmSecond: 2 }, subject("a"));
  assert.ok(atSpout.success && atSpout.value);
  assert.ok(vclose(atSpout.value.point, { x: 0, y: 1.54, z: 0.07 }, 1e-12));
});
