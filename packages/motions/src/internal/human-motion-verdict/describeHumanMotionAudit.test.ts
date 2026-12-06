import type { IAutoMovieMotionHumanAudit } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { describeHumanMotionAudit } from "./describeHumanMotionAudit";

/** A report of the given findings and nothing else. */
function report(...findings: IAutoMovieMotionHumanAudit.IFinding[]): IAutoMovieMotionHumanAudit.IReport {
  return { measures: {}, pairs: [], findings };
}

test("reads a report without findings as clean", () => {
  assert.equal(describeHumanMotionAudit(report()), "clean");
});

test("writes distances in millimetres to a tenth against their limit", () => {
  // 2.06 cm of penetration past a 1 cm limit at 2 s.
  assert.equal(
    describeHumanMotionAudit(
      report({ check: "slip", limit: 0.01, value: 0.0206, time: 2, where: "plant rightFoot" }),
    ),
    "slip 20.6 mm > 10.0 at 2.000 s (plant rightFoot)",
  );
});

test("writes speed in metres per second to a hundredth and joins findings in order", () => {
  assert.equal(
    describeHumanMotionAudit(
      report(
        { check: "speed", limit: 25, value: 25.125, time: 0.0625, where: "leftHand" },
        { check: "slip", limit: 0.005, value: 0.0075, time: 1, where: "stand leftFoot" },
      ),
    ),
    "speed 25.13 m/s > 25 at 0.063 s (leftHand); slip 7.5 mm > 5.0 at 1.000 s (stand leftFoot)",
  );
});
