import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/equine/AutoMovieArchetypeEquineStanceCue";
import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { EquineBodyPoseLimb } from "../equine-body-placement/EquineBodyPoseLimb";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import type { IEquineStanceRowsState } from "../equine-footing/IEquineStanceRowsState";
import { EQUINE_AIRS_TUCK } from "./EQUINE_AIRS_TUCK";
import { caprioleEquineAirs } from "./caprioleEquineAirs";

const G: number = 9.80665;

/** Each limb's rest chain, hip to hoof, straight down at its corner. */
function column(x: number, z: number): readonly IAutoMovieVector3[] {
  return [1.25, 0.875, 0.5, 0.25, 0].map((y: number): IAutoMovieVector3 => ({ x, y, z }));
}

/** A prepared body whose chain follows the trunk's translation from rest. */
const BODY: IEquineBodyPosePrepared<string, string> = {
  chains: {
    leftFore: column(0.25, 0.625),
    rightFore: column(-0.25, 0.625),
    leftHind: column(0.25, -0.625),
    rightHind: column(-0.25, -0.625),
  },
  centre: { x: 0, y: 1, z: 0 },
  trunk: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
  chain: (
    limb: AutoMovieArchetypeQuadrupedBody.Limb,
    trunk: AutoMovieArchetypeFrame.IMotion,
  ): readonly IAutoMovieVector3[] =>
    BODY.chains[limb].map((point: IAutoMovieVector3): IAutoMovieVector3 => ({
      x: point.x + trunk.translation.x,
      y: point.y + trunk.translation.y,
      z: point.z + trunk.translation.z,
    })),
  sole: (): number => 0,
  solve: () => {
    throw new Error("unused");
  },
};

const START: IEquineStanceRowsState = {
  trunk: { rotation: { x: 0, y: 0, z: 0, w: 1 }, translation: { x: 0, y: 0, z: 0 } },
  anchors: {
    leftFore: { x: 0.25, y: 0, z: 0.625 },
    rightFore: { x: -0.25, y: 0, z: 0.625 },
    leftHind: { x: 0.25, y: 0, z: -0.625 },
    rightHind: { x: -0.25, y: 0, z: -0.625 },
  },
};

describe("caprioleEquineAirs", (): void => {
  const cue: AutoMovieArchetypeEquineStanceCue.ICapriole = {
    kind: "capriole",
    from: 0,
    entry: 0.5,
    hold: 0.5,
    exit: 0.5,
  };
  const plan = caprioleEquineAirs(BODY, START, cue);

  test("gathers the trunk 0.06 m down on its own hooves and ends where it started", (): void => {
    assert.equal(plan.end, START);
    assert.deepEqual(plan.goal(0).trunk.translation, { x: 0, y: 0, z: 0 });
    assert.ok(Math.abs(plan.goal(1).trunk.translation.y + 0.06) < 1e-15);
    assert.deepEqual(plan.goal(0.5).limbs.leftHind, { kind: "placed", anchor: START.anchors.leftHind, fold: 0 });
  });

  test("flies the gathered trunk to g T² / 8 above it at the middle of the hold", (): void => {
    const hold = plan.hold;
    assert.ok(hold !== undefined);
    const apex: number = (G * 0.5 * 0.5) / 8;
    assert.ok(Math.abs(hold(0.25).trunk.translation.y - (apex - 0.06)) < 1e-12);
    assert.ok(Math.abs(hold(0).trunk.translation.y + 0.06) < 1e-15);
    assert.ok(Math.abs(hold(0.5).trunk.translation.y + 0.06) < 1e-15);
    // Past the hold it stays down.
    assert.deepEqual(hold(0.75).trunk, hold(0.5).trunk);
  });

  test("tucks the fores and kicks the hinds fully at the top, from untucked ends", (): void => {
    const hold = plan.hold;
    assert.ok(hold !== undefined);
    function turns(limb: EquineBodyPoseLimb): readonly number[] {
      assert.equal(limb.kind, "folded");
      return limb.kind === "folded" ? limb.turns : [];
    }
    // sin(π / 2) is exactly 1, so the top's turns are the full tucks.
    const top = hold(0.25).limbs;
    assert.deepEqual(turns(top.leftFore), [...EQUINE_AIRS_TUCK.fore]);
    assert.deepEqual(turns(top.rightHind), [...EQUINE_AIRS_TUCK.kick]);
    assert.deepEqual(turns(hold(0).limbs.leftHind).map(Math.abs), [0, 0, 0, 0]);
  });
});
