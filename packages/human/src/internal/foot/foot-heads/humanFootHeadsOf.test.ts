import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple, IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanBodySources } from "../../body-anatomy/IHumanBodySources";
import { humanBodyLawPrepareSources } from "../../body-anatomy/body-law/humanBodyLawPrepareSources";
import { createHumanParameterExample } from "../../test/people/createHumanParameterExample";
import { humanFootFrameOf } from "../foot-frame/humanFootFrameOf";
import { HUMAN_FOOT_PRIOR_PRIOR } from "../foot-prior/HUMAN_FOOT_PRIOR_PRIOR";
import { humanFootHeadsOf } from "./humanFootHeadsOf";

test.each([170, 185])("a stated length of %s mm to the ball places the head of the first metatarsal", (ballOfFootLength): void => {
  const input: IAutoMovieHumanParameters = createHumanParameterExample();
  input.body.anatomy.ballOfFootLength = ballOfFootLength;
  const foot = { footLength: 240, footBreadth: 91, ankleHeight: 64 };
  input.extremities = { ...input.extremities, feet: { left: foot, right: foot } };
  const { limbs: { feet } }: Pick<IHumanBodySources.IOriginal, "limbs"> = humanBodyLawPrepareSources(input);
  for (const side of ["left", "right"] as const) {
    const [ahead]: AutoMovieVector3Tuple = humanFootHeadsOf(humanFootFrameOf(feet[side])).heads[0]!;
    // The frame counts from the ankle, and the survey from the back of the heel.
    const read: number = ahead + HUMAN_FOOT_PRIOR_PRIOR.ankle[0] * foot.footLength;
    assert.ok(nclose(read, ballOfFootLength, 1e-9), `${side} foot: ${read} for ${ballOfFootLength}`);
  }
});
