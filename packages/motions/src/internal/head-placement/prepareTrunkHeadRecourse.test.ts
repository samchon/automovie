import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareTrunkHeadRecourse } from "./prepareTrunkHeadRecourse";

describe("prepareTrunkHeadRecourse", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {}).entry.posture;
  const tolerance: number = 0.001;

  test("keeps the initial result without fitting when the legs are not both planted", () => {
    let fits: number = 0;
    const recourse = prepareTrunkHeadRecourse(body, ["lower", "rise"], tolerance);
    const loose: IAutoMovieMotionHumanPosture = { ...standing, limbs: { ...standing.limbs, leftLeg: undefined } };
    const result: string = recourse(loose, "initial", () => (++fits, "fitted"), () => 1);
    assert.equal(result, "initial");
    assert.equal(fits, 0);
  });

  test("lowers the planted body by the least amount that meets the goal", () => {
    const top: number = standing.root.y;
    const recourse = prepareTrunkHeadRecourse(body, ["lower"], tolerance);
    const miss = (posture: IAutoMovieMotionHumanPosture): number => Math.max(0, posture.root.y - (top - 0.05));
    const result: IAutoMovieMotionHumanPosture = recourse(standing, standing, (posture) => posture, miss);
    assert.ok(miss(result) <= tolerance);
    // The search stops within its refinement of the least admitted drop.
    assert.ok(top - result.root.y <= 0.05 + AutoMovieEngineFilmTolerance.REFINEMENT + 1e-12, `drop ${top - result.root.y}`);
  });

  test("returns the nearest attempt when no amount meets the goal", () => {
    const recourse = prepareTrunkHeadRecourse(body, ["lower"], tolerance);
    const result: IAutoMovieMotionHumanPosture = recourse(standing, standing, (posture) => posture, (posture) => posture.root.y);
    assert.ok(result.root.y < standing.root.y);
  });
});
