import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/features/internal/motionActionContext";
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
