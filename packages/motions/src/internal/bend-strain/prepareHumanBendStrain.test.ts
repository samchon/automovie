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
import { HUMAN_BEND_STRAIN_UNMADE } from "./HUMAN_BEND_STRAIN_UNMADE";
import { humanBendStrainHalvesOf } from "./humanBendStrainHalvesOf";
import { prepareHumanBendStrain } from "./prepareHumanBendStrain";

describe("prepareHumanBendStrain", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const chain: IHumanBendChain = prepareHumanBendChain(body, "left")(
    prepareHumanBendTrunk(body)(motionActionContext(body, {}).entry.posture),
  )!;
  const lowerAxes = chain.axes.leftLowerArm!;
  const halves = humanBendStrainHalvesOf(chain.prepared.upperDomain.constraint);
  const neutral: IHumanBendSearchAngles = { flexion: 5, abduction: 10, twist: 0 };
  const forearm: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize({ x: 0.1, y: 0.2, z: -0.1, w: 0.95 });

  test("reads the shoulder's squared shares of its half ranges from the hanging arm without a hand rotation", (): void => {
    const strain = prepareHumanBendStrain(chain, body, "left", neutral, lowerAxes)(undefined);
    let reads: number = 0;
    const lowerWorld = (): IAutoMovieQuaternion => (++reads, forearm);
    assert.equal(strain(neutral, lowerWorld), 0);
    const u: IHumanBendSearchAngles = {
      flexion: neutral.flexion + halves[0]!,
      abduction: neutral.abduction - halves[1]! / 2,
      twist: neutral.twist,
    };
    assert.ok(Math.abs(strain(u, lowerWorld) - 1.25) < 1e-12);
    assert.equal(reads, 0);
    assert.equal(
      prepareHumanBendStrain(chain, body, "left", null, lowerAxes)(undefined)(u, lowerWorld),
      0,
    );
  });

  test("adds nothing for a hand that rests in the forearm's frame", (): void => {
    const strain = prepareHumanBendStrain(chain, body, "left", neutral, lowerAxes)(forearm);
    const u: IHumanBendSearchAngles = { flexion: 30, abduction: 20, twist: -10 };
    const shoulder: number = prepareHumanBendStrain(chain, body, "left", neutral, lowerAxes)(undefined)(u, () => forearm);
    assert.ok(Math.abs(strain(u, () => forearm) - shoulder) < 1e-9);
  });

  test("ranks a hand turn the forearm cannot make behind every place that makes it", (): void => {
    const half: number = (175 * Math.PI) / 360;
    const twist = lowerAxes.twist;
    const turned: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(forearm, {
      x: twist.x * Math.sin(half),
      y: twist.y * Math.sin(half),
      z: twist.z * Math.sin(half),
      w: Math.cos(half),
    });
    const strain: number = prepareHumanBendStrain(chain, body, "left", neutral, lowerAxes)(turned)(neutral, () => forearm);
    assert.ok(strain > HUMAN_BEND_STRAIN_UNMADE);
  });
});
