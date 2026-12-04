import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { AutoMovieEngineHingedArmSwivel } from "../../../kinematics/AutoMovieEngineHingedArmSwivel";
import type { IHingedSwivelSweptBranch } from "./IHingedSwivelSweptBranch";
import { prepareHingedSwivelSweep } from "./prepareHingedSwivelSweep";

describe("prepareHingedSwivelSweep", () => {
  test("scores a full turn at the public hinge step and refines its last sample", (): void => {
    const sampled: number[] = [];
    const refined: number[] = [];
    const branch: IHingedSwivelSweptBranch<number> = {
      probe(angle: number): number {
        sampled.push(angle);
        return angle;
      },
      steps: [],
      refined: [],
      refused: null,
    };
    const sweep = prepareHingedSwivelSweep<number>({
      better: (a: number, b: number): boolean => a > b,
      refine(_probe: (angle: number) => number, angle: number): number {
        refined.push(angle);
        return angle + 0.5;
      },
    });

    assert.equal(AutoMovieEngineHingedArmSwivel.STEP, 1);
    assert.deepEqual(sweep([branch]), { chosen: 359.5, skipped: false });
    assert.deepEqual(sampled, Array.from({ length: 360 }, (_, i) => i));
    assert.deepEqual(refined, [359]);
  });
});
