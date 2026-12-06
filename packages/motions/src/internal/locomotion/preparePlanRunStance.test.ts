import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { WALK_STEP_FOOT_PUSH } from "./WALK_STEP_FOOT_PUSH";
import { preparePlanRunStance } from "./preparePlanRunStance";

/** A 1.6 m cruising run step whose swing lasts 1.3 step periods, landing on the heel or the forefoot. */
const RUN = { stride: 1.6, share: 1.3, front: 0.2, lead: 0.05 };

describe("preparePlanRunStance", () => {
  test("seeks the mid-stance height only to the film's refinement", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const plan = preparePlanRunStance(body);
    for (const heels of [0, 10]) {
      // The plan reads `heels` five times outside the height search and once
      // for each knee reading inside it.
      let reads: number = 0;
      const props = {
        ...RUN,
        get heels(): number {
          ++reads;
          return heels;
        },
      };
      const stance = plan(props);
      // At this swing the height is sought to more than the refinement, so
      // halving a bracket under a metre wide takes at most ten readings.
      const halvings: number = Math.ceil(
        Math.log2(1 / AutoMovieEngineFilmTolerance.REFINEMENT),
      );
      assert.ok(reads <= 5 + halvings, `${reads} reads of heels ${heels}`);
      assert.ok(stance.bob.amplitude >= 0, `heels ${heels}`);
      assert.ok(
        stance.push >= heels && stance.push <= Math.max(heels, WALK_STEP_FOOT_PUSH),
        `heels ${heels}`,
      );
    }
  });

  test("plans the same stance for the same props in any order", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const plan = preparePlanRunStance(body);
    const forefoot = plan({ ...RUN, heels: 10 });
    const heel = plan({ ...RUN, heels: 0 });
    assert.deepEqual(plan({ ...RUN, heels: 10 }), forefoot);
    assert.deepEqual(preparePlanRunStance(body)({ ...RUN, heels: 0 }), heel);
  });
});
