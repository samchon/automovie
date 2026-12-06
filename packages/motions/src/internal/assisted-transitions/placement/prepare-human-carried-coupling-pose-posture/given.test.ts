import type { IAutoMovieMotionHumanCarriedCouplingPose } from "@automovie/interface";

import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { captureRefusal } from "../../../../../../../tooling/test-runner/src/support/motions/captureRefusal";
import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";
import { given } from "./given";

test("passes a found bearer through", () => {
  const bearer = {} as IAutoMovieMotionHumanCarriedCouplingPose.IBearer;
  assert.equal(given(bearer, "bearer"), bearer);
});

test("refuses a missing bearer as a participant refusal naming the role", () => {
  const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () => given(undefined, "borne"));
  assert.equal(refusal?.kind, "participant");
  assert.equal(refusal?.axis, "partner");
  assert.equal(refusal?.value, "borne");
});
