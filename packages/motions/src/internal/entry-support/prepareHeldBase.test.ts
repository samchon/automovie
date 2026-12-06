import type { IAutoMovieMotionHumanBase, IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareEnteredBase } from "./prepareEnteredBase";
import { prepareHeldBase } from "./prepareHeldBase";

describe("prepareHeldBase", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const phases = { end: 2 } as IAutoMovieMotionHumanBase.IProps<string>["phases"];

  test("holds the entry of the base it requires", () => {
    const context = motionActionContext(body, {}, { base: { kind: "kneeling" } });
    assert.deepEqual(prepareHeldBase(context, { phases }, "kneeling"), prepareEnteredBase(context, { phases }));
  });

  test("refuses an entry on another base", () => {
    const context = motionActionContext(body, {}, { base: { kind: "standing" } });
    assert.throws(() => prepareHeldBase(context, { phases }, "lying"), AutoMovieMotionHumanRefusal);
  });
});
