import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { HUMAN_GRIP_CANDIDATES_STEP } from "./HUMAN_GRIP_CANDIDATES_STEP";
import { humanGraspHandOblique } from "./humanGraspHandOblique";
import { humanGripCandidatesTilts } from "./humanGripCandidatesTilts";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("humanGripCandidatesTilts", () => {
  test("starts at 0 degrees, steps uniformly by at most STEP, and ends at the oblique palm diagonal", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    for (const side of ["left", "right"] as const) {
      const diagonal: number = humanGraspHandOblique(body, side);
      const tilts: number[] = humanGripCandidatesTilts(body, side);
      assert.ok(tilts.length >= 2);
      assert.equal(tilts[0], 0);
      assert.ok(nclose(tilts.at(-1)!, diagonal, 1e-12));
      const step: number = tilts[1]! - tilts[0]!;
      assert.ok(Math.abs(step) <= HUMAN_GRIP_CANDIDATES_STEP + 1e-12);
      for (let i: number = 1; i < tilts.length; ++i)
        assert.ok(nclose(tilts[i]! - tilts[i - 1]!, step, 1e-12));
    }
  });
});
