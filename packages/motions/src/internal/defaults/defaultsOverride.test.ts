import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { defaultsOverride } from "./defaultsOverride";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

test("defaultsOverride records each override as an overridden, cited use in the entry's unit", async () => {
  const body: IAutoMovieMotionHumanBody = await BODY;
  const part = defaultsOverride(motionActionContext(body, {}), {
    overrides: [
      { key: "drive.swing", value: 1.4, citation: "measured door" },
      { key: "step.length", value: 0.6, citation: "measured stride" },
    ],
  });
  assert.deepEqual(part.defaults, [
    { key: "drive.swing", value: 1.4, unit: "s", source: { type: "cited", citation: "measured door" }, overridden: true },
    { key: "step.length", value: 0.6, unit: "m", source: { type: "cited", citation: "measured stride" }, overridden: true },
  ]);
});

test("defaultsOverride refuses a blank citation and a key overridden twice, naming the index", async () => {
  const body: IAutoMovieMotionHumanBody = await BODY;
  assert.throws(
    () => defaultsOverride(motionActionContext(body, {}), { overrides: [{ key: "drive.swing", value: 1, citation: "  " }] }),
    (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.axis === "overrides[0].citation",
  );
  assert.throws(
    () =>
      defaultsOverride(motionActionContext(body, {}), {
        overrides: [
          { key: "drive.swing", value: 1, citation: "a" },
          { key: "drive.swing", value: 2, citation: "b" },
        ],
      }),
    (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal && error.axis === "overrides[1].key",
  );
});
