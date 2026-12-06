import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/AutoMovieArchetypeEquineStanceCue";
import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { EquineBodyPoseLimb } from "../equine-body-placement/EquineBodyPoseLimb";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import { pointEquineBodyPose } from "../equine-body-placement/pointEquineBodyPose";
import type { IEquineStanceRowsEvent } from "./IEquineStanceRowsEvent";
import type { IEquineStanceRowsPlan } from "./IEquineStanceRowsPlan";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";
import { pitchEquineStanceRows } from "./pitchEquineStanceRows";

import { EQUINE_STANCE_FOLDS } from "./EQUINE_STANCE_FOLDS";

/** Each limb's rest chain, hip to hoof, straight down at its corner. */
function column(x: number, z: number): readonly IAutoMovieVector3[] {
  return [1.25, 0.875, 0.5, 0.25, 0].map(
    (y: number): IAutoMovieVector3 => ({ x, y, z }),
  );
}

const BODY: IEquineBodyPosePrepared<string, string> = {
  chains: {
    leftFore: column(0.25, 0.625),
    rightFore: column(-0.25, 0.625),
    leftHind: column(0.25, -0.625),
    rightHind: column(-0.25, -0.625),
  },
  centre: { x: 0, y: 1, z: 0 },
  trunk: {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  },
  chain: (
    limb: AutoMovieArchetypeQuadrupedBody.Limb,
    trunk: AutoMovieArchetypeFrame.IMotion,
  ): readonly IAutoMovieVector3[] =>
    BODY.chains[limb].map(
      (point: IAutoMovieVector3): IAutoMovieVector3 =>
        pointEquineBodyPose(trunk, point),
    ),
  sole: (): number => 0,
  solve: () => {
    throw new Error("unused");
  },
};

const START: IEquineStanceRowsState = {
  trunk: {
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    translation: { x: 0, y: 0, z: 0 },
  },
  anchors: {
    leftFore: { x: 0.25, y: 0, z: 0.625 },
    rightFore: { x: -0.25, y: 0, z: 0.625 },
    leftHind: { x: 0.25, y: 0, z: -0.625 },
    rightHind: { x: -0.25, y: 0, z: -0.625 },
  },
};

const SHOULDERS: IAutoMovieVector3 = { x: 0, y: 1.25, z: 0.625 };
const HIPS: IAutoMovieVector3 = { x: 0, y: 1.25, z: -0.625 };

function phases(
  kind: "rear" | "buck",
):
  | AutoMovieArchetypeEquineStanceCue.IRear
  | AutoMovieArchetypeEquineStanceCue.IBuck {
  return { kind, pitch: 30, from: 0, entry: 1, hold: 0, exit: 1 };
}

/** The trunk's forward direction's rise, the sine of its nose-up pitch. */
function rise(trunk: AutoMovieArchetypeFrame.IMotion): number {
  return AutoMovieEngineQuaternion.rotateVector(trunk.rotation, {
    x: 0,
    y: 0,
    z: 1,
  }).y;
}

describe("pitchEquineStanceRows", (): void => {
  test("gathers a rear by lowering the haunches 0.06 m about the planted shoulders", (): void => {
    const plan: IEquineStanceRowsPlan = pitchEquineStanceRows(
      BODY,
      START,
      phases("rear"),
    );
    const gathered: AutoMovieArchetypeFrame.IMotion = plan.goal(0.35).trunk;
    const shoulders: IAutoMovieVector3 = pointEquineBodyPose(gathered, SHOULDERS);
    assert.ok(Math.abs(shoulders.y - 1.25) < 1e-12);
    assert.ok(Math.abs(shoulders.z - 0.625) < 1e-12);
    assert.ok(Math.abs(pointEquineBodyPose(gathered, HIPS).y - 1.19) < 1e-12);
  });

  test("rears to the cue's pitch about the gathered haunches with the fores folded", (): void => {
    const plan: IEquineStanceRowsPlan = pitchEquineStanceRows(
      BODY,
      START,
      phases("rear"),
    );
    const hips: IAutoMovieVector3 = pointEquineBodyPose(
      plan.goal(0.35).trunk,
      HIPS,
    );
    const reared: AutoMovieArchetypeFrame.IMotion = plan.goal(1).trunk;
    assert.ok(Math.abs(rise(reared) - 0.5) < 1e-12);
    const held: IAutoMovieVector3 = pointEquineBodyPose(reared, HIPS);
    assert.ok(Math.hypot(held.x - hips.x, held.y - hips.y, held.z - hips.z) < 1e-12);
    const fore: EquineBodyPoseLimb = plan.goal(1).limbs.leftFore;
    if (fore.kind !== "folded") return assert.fail("the reared fore stays down");
    assert.deepEqual(fore.turns, [...EQUINE_STANCE_FOLDS.rear]);
    assert.deepEqual(plan.goal(1).limbs.leftHind, {
      kind: "placed",
      anchor: START.anchors.leftHind,
      fold: 0,
    });
    assert.deepEqual(
      plan.events.map((event: IEquineStanceRowsEvent): string => event.label),
      ["leftForeOff", "leftForeOn", "rightForeOff", "rightForeOn"],
    );
    assert.equal(plan.end, START);
  });

  test("bucks nose-down about the gathered shoulders with the hinds folded", (): void => {
    const plan: IEquineStanceRowsPlan = pitchEquineStanceRows(
      BODY,
      START,
      phases("buck"),
    );
    assert.ok(
      Math.abs(pointEquineBodyPose(plan.goal(0.35).trunk, SHOULDERS).y - 1.19) <
        1e-12,
    );
    assert.ok(Math.abs(rise(plan.goal(1).trunk) + 0.5) < 1e-12);
    const hind: EquineBodyPoseLimb = plan.goal(1).limbs.rightHind;
    if (hind.kind !== "folded") return assert.fail("the bucking hind stays down");
    assert.deepEqual(hind.turns, [...EQUINE_STANCE_FOLDS.kick]);
    assert.deepEqual(
      plan.events.map((event: IEquineStanceRowsEvent): string => event.label),
      ["leftHindOff", "leftHindOn", "rightHindOff", "rightHindOn"],
    );
  });
});
