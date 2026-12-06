import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readFloorRiseEntry } from "./readFloorRiseEntry";
import { writeLyingOrientation } from "./writeLyingOrientation";

describe("readFloorRiseEntry", () => {
  function lying(turn: number): IAutoMovieMotionHumanPosture {
    return { ...writeLyingOrientation({ yaw: 40, turn }), root: { x: 0, y: 0.12, z: 0 }, joints: {}, limbs: {} };
  }

  test("rises supine within a quarter turn of the back and prone beyond it", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const [turn, entry] of [[0, "supine"], [89, "supine"], [-89, "supine"], [91, "prone"], [-120, "prone"], [180, "prone"]] as const)
      assert.equal(
        readFloorRiseEntry(motionActionContext(body, {}, { posture: lying(turn), base: { kind: "lying" } })),
        entry,
        `${turn}`,
      );
  });

  test("rises from low for a body kneeling or crouched", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    for (const kind of ["kneeling", "crouched"] as const)
      assert.equal(readFloorRiseEntry(motionActionContext(body, {}, { base: { kind } })), "low");
  });
});
