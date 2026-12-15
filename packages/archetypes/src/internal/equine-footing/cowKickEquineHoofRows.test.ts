import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeEquineComfortCue } from "../../animals/equine/AutoMovieArchetypeEquineComfortCue";
import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import type { IEquineStanceRowsPlan } from "./IEquineStanceRowsPlan";
import type { IEquineStanceRowsState } from "./IEquineStanceRowsState";
import { cowKickEquineHoofRows } from "./cowKickEquineHoofRows";

import { EQUINE_COW_KICK } from "./EQUINE_COW_KICK";

/** Each limb's rest chain, hip to hoof, straight down at its corner. */
function column(x: number, z: number): readonly IAutoMovieVector3[] {
  return [1.25, 0.875, 0.5, 0.25, 0].map(
    (y: number): IAutoMovieVector3 => ({ x, y, z }),
  );
}

/** A body whose chains follow the trunk's translation from rest. */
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
      (point: IAutoMovieVector3): IAutoMovieVector3 => ({
        x: point.x + trunk.translation.x,
        y: point.y + trunk.translation.y,
        z: point.z + trunk.translation.z,
      }),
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

const CUE: AutoMovieArchetypeEquineComfortCue.ICowKick = {
  kind: "cowKick",
  side: "right",
  from: 0,
  entry: 0.5,
  hold: 0,
  exit: 0.5,
};

describe("cowKickEquineHoofRows", (): void => {
  const plan: IEquineStanceRowsPlan = cowKickEquineHoofRows(BODY, START, CUE);
  const loaded: AutoMovieArchetypeFrame.IMotion = plan.goal(0.35).trunk;

  test("kicks the hind of its side and returns to its start", (): void => {
    assert.equal(plan.end, START);
    assert.deepEqual(plan.keys, [0.35, 1]);
    assert.deepEqual(
      plan.events.map((event: { label: string }): string => event.label),
      ["rightHindOff", "rightHindOn"],
    );
    assert.deepEqual(plan.goal(0.35).limbs.rightHind, {
      kind: "placed",
      anchor: START.anchors.rightHind,
      fold: 0,
    });
  });

  test("folds the released hind from its loaded chain to the full kick", (): void => {
    const chain: readonly IAutoMovieVector3[] = BODY.chain(
      "rightHind",
      loaded,
      { kind: "placed", anchor: START.anchors.rightHind, fold: 0 },
    );
    assert.deepEqual(plan.goal(1).limbs.rightHind, {
      kind: "folded",
      chain,
      turns: [...EQUINE_COW_KICK],
    });
    assert.deepEqual(plan.goal(1).trunk, loaded);
    assert.deepEqual(plan.goal(1).limbs.leftHind, {
      kind: "placed",
      anchor: START.anchors.leftHind,
      fold: 0,
    });
  });
});
