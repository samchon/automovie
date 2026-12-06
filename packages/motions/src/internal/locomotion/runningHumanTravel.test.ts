import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { runningHumanTravel } from "./runningHumanTravel";

describe("runningHumanTravel", () => {
  test("runs the jog, run and sprint paces", () => {
    for (const pace of ["jog", "run", "sprint"] as const) assert.equal(runningHumanTravel(pace), true);
  });

  test("walks the slow, normal and fast paces", () => {
    for (const pace of ["slow", "normal", "fast"] as const) assert.equal(runningHumanTravel(pace), false);
  });
});
