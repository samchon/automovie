import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { floorHumanKnotTiming } from "./floorHumanKnotTiming";

describe("floorHumanKnotTiming", () => {
  // The stage programs' floor: 1e-10 (Seidel tolerance) x 100 / 2 = 5e-9 s.
  const STAGE: number = 5e-9;

  test("takes sqrt(eps) of a long piece, where the path's own floor dominates", () => {
    for (const length of [1, 2.5, 30])
      assert.ok(
        Math.abs(floorHumanKnotTiming(length) - Math.sqrt(Number.EPSILON) * length) <
          1e-24,
      );
  });

  test("never falls below the stage programs' 5e-9 s floor", () => {
    for (const length of [0, 1e-3, 0.1, 0.3])
      assert.ok(Math.abs(floorHumanKnotTiming(length) - STAGE) < 1e-24);
  });

  test("switches floors where sqrt(eps) L meets 5e-9 s", () => {
    const crossing: number = STAGE / Math.sqrt(Number.EPSILON);
    assert.ok(floorHumanKnotTiming(crossing * 0.99) === floorHumanKnotTiming(0));
    assert.ok(floorHumanKnotTiming(crossing * 1.01) > STAGE);
  });
});
