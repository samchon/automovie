import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieMotionHumanEntryState, IAutoMovieRigidTransform } from "@automovie/interface";

import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";
import { continuedPlane } from "./continuedPlane";

// A 20° incline about the x axis, its origin on the floor.
const incline: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(20),
};
function sole(part: "leftFoot" | "rightFoot", frame: IAutoMovieRigidTransform | undefined, kind: string = "bear") {
  return { part, kind, support: { kind: "ground", frame } };
}
function entry(overrides: object = {}): IAutoMovieMotionHumanEntryState {
  return {
    time: 2,
    from: { offset: 1, motion: { end: 1 } },
    supports: [sole("leftFoot", incline), sole("rightFoot", incline)],
    ...overrides,
  } as unknown as IAutoMovieMotionHumanEntryState;
}
function refused(run: () => unknown): AutoMovieMotionHumanRefusal {
  try {
    run();
  } catch (error) {
    if (error instanceof AutoMovieMotionHumanRefusal) return error;
    throw error;
  }
  assert.fail("expected a refusal");
}

test("continues the outgoing plane both soles bear on", () => {
  assert.equal(continuedPlane(entry(), incline, 1), incline);
});

test("admits a requested frame elsewhere on the same plane", () => {
  const along: IAutoMovieRigidTransform = {
    position: AutoMovieEngineQuaternion.rotateVector(incline.rotation, { x: 0.4, y: 0, z: 1.5 }),
    rotation: incline.rotation,
  };
  assert.equal(continuedPlane(entry(), along, 1), incline);
});

test("refuses an entry with no predecessor, then one not adjacent to it", () => {
  assert.equal(refused(() => continuedPlane(entry({ from: undefined }), incline, 1)).axis, "slip");
  assert.equal(refused(() => continuedPlane(entry({ time: 2.5 }), incline, 1)).axis, "end");
  assert.equal(refused(() => continuedPlane(entry(), incline, 1.5e-3)).axis, "end");
});

test("refuses soles that do not both bear on a framed ground", () => {
  for (const supports of [
    [sole("leftFoot", incline)],
    [sole("leftFoot", incline), sole("rightFoot", incline, "touch")],
    [sole("leftFoot", incline), sole("rightFoot", undefined)],
  ])
    assert.equal(refused(() => continuedPlane(entry({ supports }), incline, 1)).axis, "slip");
});

test("refuses a tilted or offset plane beyond the film's refinement", () => {
  const tilted: IAutoMovieRigidTransform = {
    position: incline.position,
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(30),
  };
  const lifted: IAutoMovieRigidTransform = { position: { x: 0, y: 0.05, z: 0 }, rotation: incline.rotation };
  assert.equal(refused(() => continuedPlane(entry(), tilted, 1)).axis, "ground");
  assert.equal(refused(() => continuedPlane(entry(), lifted, 1)).axis, "ground");
  assert.equal(
    refused(() => continuedPlane(entry({ supports: [sole("leftFoot", incline), sole("rightFoot", tilted)] }), incline, 1)).axis,
    "ground",
  );
});
