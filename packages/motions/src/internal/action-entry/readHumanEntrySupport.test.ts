import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { readHumanEntrySupport } from "./readHumanEntrySupport";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

test("readHumanEntrySupport reads the first support bearing the part, or none", async () => {
  const body: IAutoMovieMotionHumanBody = await BODY;
  const first = { part: "leftFoot" as const, kind: "plant" as const, support: { kind: "ground" as const } };
  const second = { part: "leftFoot" as const, kind: "plant" as const, support: { kind: "ground" as const } };
  const context = motionActionContext(body, {}, { supports: [first, second] });
  assert.equal(readHumanEntrySupport(context, "leftFoot"), first);
  assert.equal(readHumanEntrySupport(context, "rightFoot"), null);
});
