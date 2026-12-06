import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHumanBendChain } from "../bend-search/IHumanBendChain";
import type { IHumanBendSearchAngles } from "../bend-search/IHumanBendSearchAngles";
import { prepareHumanBendChain } from "../bend-search/prepareHumanBendChain";
import { prepareHumanBendTrunk } from "../bend-search/prepareHumanBendTrunk";
import { prepareHumanBendStrain } from "./prepareHumanBendStrain";
import { prepareHumanBendStrainLeast } from "./prepareHumanBendStrainLeast";

describe("prepareHumanBendStrainLeast", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const chain: IHumanBendChain = prepareHumanBendChain(body, "right")(
    prepareHumanBendTrunk(body)(motionActionContext(body, {}).entry.posture),
  )!;
  const neutral: IHumanBendSearchAngles = { flexion: 0, abduction: 15, twist: 5 };

  test("defers nothing without a hand rotation", (): void => {
    assert.equal(prepareHumanBendStrainLeast(chain, neutral)(undefined), null);
  });

  test("bounds the full strain from below at every sampled place and hand turn", (): void => {
    const lowerAxes = chain.axes.rightLowerArm!;
    const forearm: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    for (const hand of [
      { x: 0, y: 0, z: 0, w: 1 },
      AutoMovieEngineQuaternion.normalize({ x: 0.3, y: -0.2, z: 0.4, w: 0.8 }),
      AutoMovieEngineQuaternion.normalize({ x: 0.99, y: 0, z: 0, w: 0.1 }),
    ]) {
      const least = prepareHumanBendStrainLeast(chain, neutral)(hand)!;
      const full = prepareHumanBendStrain(chain, body, "right", neutral, lowerAxes)(hand);
      for (const flexion of [-40, 0, 60, 150])
        for (const abduction of [0, 45, 120])
          for (const twist of [-60, 0, 60]) {
            const u: IHumanBendSearchAngles = { flexion, abduction, twist };
            assert.ok(least(u) <= full(u, () => forearm), JSON.stringify(u));
          }
    }
  });

  test("reads a hanging arm without a neutral as no strain", (): void => {
    const least = prepareHumanBendStrainLeast(chain, null)({ x: 0, y: 0, z: 0, w: 1 })!;
    assert.equal(least({ flexion: 90, abduction: 90, twist: 90 }), 0);
  });
});
