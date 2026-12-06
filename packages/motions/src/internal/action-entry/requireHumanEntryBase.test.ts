import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/features/internal/motionActionContext";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { requireHumanEntryBase } from "./requireHumanEntryBase";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

test("requireHumanEntryBase returns the entry base when its kind is admitted", async () => {
  const body: IAutoMovieMotionHumanBody = await BODY;
  const context = motionActionContext(body, {});
  assert.equal(requireHumanEntryBase(context, ["standing", "seated"]), context.entry.base);
});

test("requireHumanEntryBase refuses another base with the admitted kinds as alternatives", async () => {
  const body: IAutoMovieMotionHumanBody = await BODY;
  assert.throws(
    () => requireHumanEntryBase(motionActionContext(body, {}), ["seated", "kneeling"]),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "base" &&
      error.value === "standing" &&
      error.reason === "the act starts seated or kneeling, and the body enters it standing" &&
      error.fix === "end the preceding action seated or kneeling",
  );
});
