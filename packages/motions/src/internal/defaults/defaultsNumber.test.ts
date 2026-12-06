import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { defaultsNumber } from "./defaultsNumber";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

test("defaultsNumber returns a numeric entry's value and use", async () => {
  const body: IAutoMovieMotionHumanBody = await BODY;
  const read = defaultsNumber(motionActionContext(body, {}), { key: "drive.swing" });
  assert.equal(read.value, 0.8);
  assert.equal(read.use.key, "drive.swing");
});

test("defaultsNumber refuses the list-valued recourse ladder on its key", async () => {
  const body: IAutoMovieMotionHumanBody = await BODY;
  assert.throws(
    () => defaultsNumber(motionActionContext(body, {}), { key: "reach.recourse" }),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal && error.axis === "key" && error.value === "reach.recourse",
  );
});
