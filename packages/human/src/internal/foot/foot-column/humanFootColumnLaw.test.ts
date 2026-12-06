import type { IAutoMovieHumanFootColumnLaw, IAutoMovieHumanFootGuide } from "@automovie/interface";
import type { Singleton } from "tstl";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { HUMAN_FOOT_COLUMN_KNOTS } from "./HUMAN_FOOT_COLUMN_KNOTS";
import { humanFootColumnLaw } from "./humanFootColumnLaw";

const TOLERANCE: number = 1e-9;
const BORDERS: readonly ("lateral" | "medial")[] = ["lateral", "medial"];

describe("humanFootColumnLaw", () => {
  test("builds the plan once and hands the same plan to every reader", () => {
    const law: Singleton<IAutoMovieHumanFootColumnLaw.IPlan> = humanFootColumnLaw("lateral");
    const first: IAutoMovieHumanFootColumnLaw.IPlan = law.get();
    assert.equal(law.get(), first);
  });

  test("fits each border's along and across places over its knots' heights by least squares", () => {
    for (const which of BORDERS) {
      const plan: IAutoMovieHumanFootColumnLaw.IPlan = humanFootColumnLaw(which).get();
      const knots: readonly IAutoMovieHumanFootGuide.IFanKnot[] = HUMAN_FOOT_COLUMN_KNOTS[which];
      const reads: readonly [1 | 2, (h: number) => number][] = [
        [1, plan.along],
        [2, plan.across],
      ];
      for (const [column, read] of reads) {
        for (let k: number = 0; k <= 2; k++) {
          const moment: number = knots.reduce(
            (s: number, q: IAutoMovieHumanFootGuide.IFanKnot): number => s + (q[column] - read(q[4])) * q[4] ** k,
            0,
          );
          assert.ok(Math.abs(moment) <= TOLERANCE, `${which} ${column} ${k}: ${moment}`);
        }
      }
    }
  });
});
