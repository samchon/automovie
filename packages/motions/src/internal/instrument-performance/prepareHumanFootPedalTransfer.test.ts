import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_FOOT_BEARING } from "../foot-support/HUMAN_FOOT_BEARING";
import { prepareHumanFootOffset } from "../jump/prepareHumanFootOffset";
import type { IHumanFootPedalTransfer } from "./IHumanFootPedalTransfer";
import { prepareHumanFootPedalTransfer } from "./prepareHumanFootPedalTransfer";
import { readHumanFootSocketHeight } from "./readHumanFootSocketHeight";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

const STAGING: IAutoMovieMotionHumanFoot.IPedalStaging = { start: 0, end: 0.5, clearance: 0.04 };

/** Half the plate's depth along its forward axis, metres. */
const HALF_DEPTH: number = 0.1;

/** A level plate `lift` above the floor, 0.25 m before the right ankle, its forward axis +Z. */
function plate(context: IAutoMovieMotionHumanActionContext, lift: number): IAutoMovieRigidTransform {
  const { ankle } = context.entry.feet.right;
  return {
    position: { x: ankle.x, y: lift, z: ankle.z + 0.25 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(180),
  };
}

function transfer(
  context: IAutoMovieMotionHumanActionContext,
  pivot: "heel" | "ankle",
  staging: IAutoMovieMotionHumanFoot.IPedalStaging,
  at: IAutoMovieRigidTransform = plate(context, 0.05),
): IHumanFootPedalTransfer {
  return prepareHumanFootPedalTransfer(context, "right", pivot, staging, at, HALF_DEPTH, 0);
}

function refused(error: unknown): boolean {
  return error instanceof AutoMovieMotionHumanRefusal && error.kind === "reach" && error.axis === "staging";
}

function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return AutoMovieEngineVector3.distance(a, b) < 1e-9;
}

test("rocks the released foot on its grounded heel until the ball bears just inside the plate's near rim", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const { rest }: IHumanFootPedalTransfer = transfer(context, "heel", STAGING);
  const socket = (name: IAutoMovieMotionHumanFoot.Socket): IAutoMovieVector3 =>
    prepareHumanFootOffset(body, "right", name)(0);
  assert.ok(Math.abs(readHumanFootSocketHeight(rest, socket("heel"))) < 1e-9);
  const { position }: IAutoMovieRigidTransform = plate(context, 0.05);
  const ball: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    rest.ankle,
    AutoMovieEngineQuaternion.rotateVector(rest.rotation, socket("ball")),
  );
  assert.ok(near(ball, { ...position, z: position.z - HALF_DEPTH + HUMAN_FOOT_BEARING }));
});

test("raises the path's apex by the clearance over the midpoint of the entry and the staged foot", async () => {
  const context = motionActionContext(await humanFixtureBody("m-average"), {});
  const entry: IAutoMovieMotionHumanFoot.IPlacement = context.entry.feet.right;
  const at: IAutoMovieMotionHumanFoot.IPlacement = {
    ankle: { ...entry.ankle, z: entry.ankle.z + 0.2 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(20),
  };
  const moved: IHumanFootPedalTransfer = transfer(context, "ankle", { ...STAGING, at });
  assert.equal(moved.entry, entry);
  assert.equal(moved.rest, at);
  assert.equal(moved.plant.part, "rightFoot");
  assert.ok(near(moved.apex.ankle, { ...entry.ankle, y: entry.ankle.y + 0.04, z: entry.ankle.z + 0.1 }));
  // Halfway between the two orientations.
  const angle = (q: IAutoMovieMotionHumanFoot.IPlacement["rotation"]): number =>
    AutoMovieEngineQuaternion.angle(moved.apex.rotation, q);
  assert.ok(Math.abs(angle(entry.rotation) - angle(at.rotation)) < 1e-9);
});

test("admits a displayed foot above the floor on its target, and nothing else", async () => {
  const context = motionActionContext(await humanFixtureBody("m-average"), {});
  const entry: IAutoMovieMotionHumanFoot.IPlacement = context.entry.feet.right;
  const at: IAutoMovieMotionHumanFoot.IPlacement = { ...entry, ankle: { ...entry.ankle, z: entry.ankle.z + 0.2 } };
  const { apex, admit }: IHumanFootPedalTransfer = transfer(context, "ankle", { ...STAGING, at });
  const shown: IAutoMovieRigidTransform = { position: apex.ankle, rotation: apex.rotation };
  admit(shown);
  admit(shown, apex);
  assert.throws(() => admit(shown, at), refused);
  assert.throws(() => admit({ ...shown, position: { ...apex.ankle, y: apex.ankle.y - 0.1 } }), refused);
});

test("refuses a foot without a ground plant, a staged heel off the ground, or a plate the heel cannot rock to", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const unplanted = motionActionContext(body, {}, {
    supports: [{ part: "leftFoot", kind: "plant", support: { kind: "ground" } }],
  });
  assert.throws(() => transfer(unplanted, "heel", STAGING), refused);
  const entry: IAutoMovieMotionHumanFoot.IPlacement = context.entry.feet.right;
  const raised: IAutoMovieMotionHumanFoot.IPlacement = { ...entry, ankle: { ...entry.ankle, y: entry.ankle.y + 0.05 } };
  assert.throws(() => transfer(context, "heel", { ...STAGING, at: raised }), refused);
  // Without a staged foot only a heel pivot places one.
  assert.throws(() => transfer(context, "ankle", STAGING), refused);
  // A plate on the floor, beyond the ball's rocker arc, or tilted.
  assert.throws(() => transfer(context, "heel", STAGING, plate(context, 0)), refused);
  assert.throws(() => transfer(context, "heel", STAGING, plate(context, 0.5)), refused);
  const tilted: IAutoMovieRigidTransform = {
    ...plate(context, 0.05),
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(10),
  };
  assert.throws(() => transfer(context, "heel", STAGING, tilted), refused);
});
