import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/AutoMovieArchetypeEquineStanceCue";
import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { IEquineBodyPoseGoal } from "../equine-body-placement/IEquineBodyPoseGoal";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import type { IEquineStanceRowsPlan } from "../equine-footing/IEquineStanceRowsPlan";
import type { IEquineStanceRowsState } from "../equine-footing/IEquineStanceRowsState";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { heldEquineAirs } from "./heldEquineAirs";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const START: IEquineStanceRowsState = {
  trunk: { rotation: { x: 0, y: 0, z: 0, w: 1 }, translation: ORIGIN },
  anchors: { leftFore: ORIGIN, rightFore: ORIGIN, leftHind: ORIGIN, rightHind: ORIGIN },
};
const BODY: IEquineBodyPosePrepared<string, string> = {
  chains: { leftFore: [ORIGIN], rightFore: [ORIGIN], leftHind: [ORIGIN], rightHind: [ORIGIN] },
  centre: ORIGIN,
  trunk: { translation: ORIGIN, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
  chain: (limb: AutoMovieArchetypeQuadrupedBody.Limb): readonly IAutoMovieVector3[] => BODY.chains[limb],
  sole: (): number => 0,
  solve: () => {
    throw new Error("unused");
  },
};

/** A rear planner that records the cues it is asked for. */
function recorder(asked: AutoMovieArchetypeEquineStanceCue.IRear[]): (cue: AutoMovieArchetypeEquineStanceCue.IRear) => IEquineStanceRowsPlan {
  return (cue: AutoMovieArchetypeEquineStanceCue.IRear): IEquineStanceRowsPlan => {
    asked.push(cue);
    return {
      cue,
      start: START,
      end: START,
      keys: [1],
      events: [],
      goal: (): IEquineBodyPoseGoal => ({
        trunk: START.trunk,
        limbs: {
          leftFore: { kind: "placed", anchor: ORIGIN, fold: 0 },
          rightFore: { kind: "placed", anchor: ORIGIN, fold: 0 },
          leftHind: { kind: "placed", anchor: ORIGIN, fold: 0 },
          rightHind: { kind: "placed", anchor: ORIGIN, fold: 0 },
        },
      }),
    };
  };
}

describe("heldEquineAirs", (): void => {
  const phases = { from: 0.5, entry: 1, hold: 2, exit: 1.5 };

  test("holds a pesade as a rear at 45 degrees over the air's phases, under the air's cue", (): void => {
    const asked: AutoMovieArchetypeEquineStanceCue.IRear[] = [];
    const air: AutoMovieArchetypeEquineStanceCue.IAir = { kind: "air", air: "pesade", ...phases };
    const plan = heldEquineAirs(BODY, air, recorder(asked));
    assert.deepEqual(asked, [{ kind: "rear", pitch: 45, ...phases }]);
    assert.equal(plan.cue, air);
    assert.equal(plan.hold, undefined);
  });

  test("leaps a courbette from a levade at its 32.5 degrees", (): void => {
    const asked: AutoMovieArchetypeEquineStanceCue.IRear[] = [];
    const plan = heldEquineAirs(BODY, { kind: "courbette", leaps: 2, ...phases }, recorder(asked));
    assert.deepEqual(asked, [{ kind: "rear", pitch: 32.5, ...phases }]);
    assert.equal(plan.cue.kind, "courbette");
    assert.ok(plan.hold !== undefined);
  });
});
