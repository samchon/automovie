import type { IAutoMovieJointPose, IAutoMovieJointTurn, IAutoMovieSkeleton } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryTransform as Transform } from "../../math/algebra/AutoMovieGeometryTransform";
import { DEFAULT_HUMANOID_TURNS } from "../humanoid-rom/DEFAULT_HUMANOID_TURNS";
import { prepareJointTurns } from "./prepareJointTurns";

const bones: IAutoMovieSkeleton["bones"] = (["leftLowerLeg", "rightLowerLeg"] as const).map((bone) => ({
  bone, parent: null, rest: Transform.identity(), constraint: null,
}));
const TURN: IAutoMovieJointTurn = {
  bone: "leftLowerLeg", axis: "twist", by: "flexion", rows: [{ at: 0, turn: 1 }, { at: 10, turn: 5 }, { at: 30, turn: 9 }],
};
function knee(flexion: number | null, twist: number | null = null): IAutoMovieJointPose {
  return { bone: "leftLowerLeg", flexion, abduction: null, twist };
}

describe("prepareJointTurns", (): void => {
  test("a bent knee turns its shin inward on both sides", (): void => {
    const turn = prepareJointTurns({ bones, turns: [...DEFAULT_HUMANOID_TURNS] });
    for (const bone of ["leftLowerLeg", "rightLowerLeg"] as const)
      for (const [flexion, inward] of [[0, 0], [10, 3.41], [45, 11.29], [90, 14.88], [150, 14.99]] as const) {
        const [joint] = turn([{ ...knee(flexion), bone }]);
        assert.ok(Math.abs((joint!.twist ?? 0) + inward) < 1e-9, `${bone} ${flexion} ${joint!.twist}`);
      }
  });

  test("counts from the angle at which the bones were bound", (): void => {
    const turn = prepareJointTurns({ bones, turns: [TURN] }, {
      leftLowerLeg: { flexion: { sign: 1, neutral: 5 }, twist: { sign: -1, neutral: 2 } },
    });
    assert.equal(turn([knee(5)])[0]!.twist, null);
    assert.equal(turn([knee(20)])[0]!.twist, 2 + 7 - 3);
    assert.equal(turn([knee(-9)])[0]!.twist, 2 + 1 - 3);
  });

  test("keeps a stated angle, and returns the same joints where none turns", (): void => {
    const turn = prepareJointTurns({ bones, turns: [TURN] });
    for (const joints of [[], [knee(20, 0)], [knee(null)]]) assert.equal(turn(joints), joints);
    // The last statement about a joint counts.
    assert.deepEqual(turn([knee(20, 3), knee(10)]), [knee(10, 4)]);
  });

  test("leaves out a turn that cannot be read", (): void => {
    const joints: IAutoMovieJointPose[] = [knee(20)];
    for (const over of [{ rows: [] }, { by: "twist" }, { bone: "leftHand" }] as const)
      assert.equal(prepareJointTurns({ bones, turns: [{ ...TURN, ...over } as IAutoMovieJointTurn] })(joints), joints);
    assert.equal(prepareJointTurns({ bones })(joints), joints);
  });
});
