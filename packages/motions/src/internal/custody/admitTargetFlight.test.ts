import type { IAutoMovieMotionHumanCustodyAimAt } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { admitTargetFlight } from "./admitTargetFlight";

function target(duration: number): IAutoMovieMotionHumanCustodyAimAt {
  return {
    type: "target",
    target: {
      type: "world",
      transform: { position: { x: 0, y: 0, z: 1 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    },
    duration,
  };
}

describe("admitTargetFlight", () => {
  test("admits a target aim with a positive flight time and any other aim", () => {
    admitTargetFlight(target(0.25));
    admitTargetFlight({ type: "velocity", velocity: { x: 0, y: 1, z: 0 } });
  });

  test("refuses a target aim with no flight time, beside the admitted one", () => {
    for (const duration of [0, -0.5])
      assert.throws(
        () => admitTargetFlight(target(duration)),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal && error.axis === "aim.seconds" && error.value === duration,
      );
  });
});
