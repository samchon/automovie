import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { isStanding } from "./isStanding";

describe("isStanding", () => {
  const entered = (
    kind: IAutoMovieMotionHumanBase.Kind,
  ): Pick<IAutoMovieMotionHumanActionContext, "entry"> =>
    ({ entry: { base: { kind } } }) as Pick<IAutoMovieMotionHumanActionContext, "entry">;

  test("reads standing as true and the low bases as false", () => {
    assert.equal(isStanding(entered("standing"), "crawl"), true);
    assert.equal(isStanding(entered("kneeling"), "crawl"), false);
    assert.equal(isStanding(entered("crouched"), "crawl"), false);
  });

  for (const kind of ["lying", "seated"] as const)
    test(`refuses a ${kind} entry, naming the three bases it starts from`, () => {
      assert.throws(
        () => isStanding(entered(kind), "inchworm"),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "base" &&
          error.axis === "base" &&
          error.value === kind &&
          error.feasible?.kind === "alternatives" &&
          error.feasible.values.join() === "standing,kneeling,crouched" &&
          error.reason.startsWith("inchworm "),
      );
    });
});
