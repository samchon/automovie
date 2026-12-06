import type { IAutoMovieMotionHumanVerdicts } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { describeHumanMotionVerdict } from "./describeHumanMotionVerdict";

const FINDING: IAutoMovieMotionHumanVerdicts.IFinding = {
  check: "slip",
  subject: "ann",
  act: "walk",
  instance: 1,
  value: 0.00712,
  limit: 0.005,
  time: 2.5,
  where: "rightFoot",
};

describe("describeHumanMotionVerdict", () => {
  test("reads a clean report as clean", () => {
    assert.equal(describeHumanMotionVerdict({ clean: true, findings: [] }), "clean");
  });

  test("joins each finding's place, check, value over limit, time and where; timing by its where alone", () => {
    assert.equal(
      describeHumanMotionVerdict({
        clean: false,
        findings: [FINDING, { ...FINDING, act: "", check: "timing", where: "cue late" }],
      }),
      "ann.walk#1 slip 0.0071 over 0.005 at 2.50 s (rightFoot); ann timing cue late",
    );
  });
});
