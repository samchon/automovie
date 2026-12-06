import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { expectHumanBase } from "./expectHumanBase";

describe("expectHumanBase", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  test("admits an entry on the base the act needs", () => {
    for (const kind of ["standing", "kneeling", "lying"] as const)
      expectHumanBase(motionActionContext(body, {}, { base: { kind } }), kind);
  });

  test("refuses another base, naming the needed one and the act that enters it", () => {
    const cases = [
      ["kneeling", "standing", "a stand or a rise"],
      ["standing", "kneeling", "a kneel"],
      ["standing", "lying", "a lie down"],
      ["lying", "seated", "a sit"],
    ] as const;
    for (const [entered, needed, by] of cases)
      assert.throws(
        () => expectHumanBase(motionActionContext(body, {}, { base: { kind: entered } }), needed),
        (error: unknown): boolean => {
          assert.ok(error instanceof AutoMovieMotionHumanRefusal);
          assert.equal(error.kind, "base");
          assert.equal(error.value, entered);
          assert.deepEqual(error.feasible, { kind: "alternatives", values: [needed] });
          assert.ok(error.fix.startsWith(`perform ${by} before this act`), error.fix);
          return true;
        },
        `${entered} -> ${needed}`,
      );
  });
});
