import type { AutoMovieQuaternionTuple, IAutoMovieHumanJointCentres, IAutoMovieHumanNeutral } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanJointTurnDerive } from "./humanJointTurnDerive";

describe("humanJointTurnDerive", () => {
  test("gives a bone without a pose channel its neutral turn relative to its parent", () => {
    // About z by 0.6 and 0.2 radians: the child turns 0.4 past its parent.
    const joints: IAutoMovieHumanJointCentres.IJoint[] = [joint("prop", null), joint("prop.tip", "prop")];
    const turns: Map<string, number> = humanJointTurnDerive(neutral(joints, [["prop", about(0.6)], ["prop.tip", about(1.0)]]), joints);
    assert.deepEqual([...turns.keys()], ["prop", "prop.tip"]);
    assert.ok(Math.abs((turns.get("prop") ?? NaN) - 0.6) <= 1e-12);
    assert.ok(Math.abs((turns.get("prop.tip") ?? NaN) - 0.4) <= 1e-12);
  });

  test("gives no turn to bones that stand at their bind", () => {
    const joints: IAutoMovieHumanJointCentres.IJoint[] = [joint("prop", null), joint("prop.tip", "prop")];
    const turns: Map<string, number> = humanJointTurnDerive(neutral(joints, [["prop", about(0.7)], ["prop.tip", about(0.7)]]), joints);
    assert.ok(Math.abs((turns.get("prop.tip") ?? NaN)) <= 1e-7);
  });

  test("measures a turn past a half turn the short way, at most a half turn", () => {
    const joints: IAutoMovieHumanJointCentres.IJoint[] = [joint("prop", null)];
    const turns: Map<string, number> = humanJointTurnDerive(neutral(joints, [["prop", about(1.5 * Math.PI)]]), joints);
    assert.ok(Math.abs((turns.get("prop") ?? NaN) - 0.5 * Math.PI) <= 1e-12);
  });
});

function about(angle: number): AutoMovieQuaternionTuple {
  return [0, 0, Math.sin(angle / 2), Math.cos(angle / 2)];
}

function joint(bone: string, parent: string | null): IAutoMovieHumanJointCentres.IJoint {
  return { bone, parent, position: [0, 0, 0], toward: [0, 100, 0], tip: null, radius: 10 };
}

function neutral(
  joints: IAutoMovieHumanJointCentres.IJoint[],
  turns: [string, AutoMovieQuaternionTuple][],
): IAutoMovieHumanNeutral.IOutput {
  return { joints, turns: new Map(turns), resting: new Map(), forearms: new Map() };
}
