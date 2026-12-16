import { AutoMovieCoreSolidVector as V } from "@automovie/core";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanBodyLaw } from "../../../generation/anatomy/AutoMovieHumanBodyLaw";
import { AutoMovieHumanHeadEyeMargin } from "../../../generation/head/eye/AutoMovieHumanHeadEyeMargin";
import { humanLoftApertureEvaluate } from "../../loft-sampling/loft-aperture/humanLoftApertureEvaluate";
import { M_AVERAGE } from "../../test/people/M_AVERAGE";
import { HUMAN_HEAD_PRIOR_PRIOR } from "../head-prior/HUMAN_HEAD_PRIOR_PRIOR";

test("both drawn margins realize the individual pupil height and 3D canthal chord", (): void => {
  const params = structuredClone(M_AVERAGE.params);
  params.head.face.eyePair.left.palpebralFissureHeight = 7;
  params.head.face.eyePair.right.palpebralFissureHeight = 11;
  const head = AutoMovieHumanBodyLaw.prepareSources(params).headSource();
  assert.ok(head.success);
  const { source, eyes, landmarks } = head.value;
  const plan = source.tapeInvariant.plan;
  for (const eye of eyes) {
    const side = eye.side;
    const expected = params.head.face.eyePair[side];
    const aperture = AutoMovieHumanHeadEyeMargin.margin(
      plan, HUMAN_HEAD_PRIOR_PRIOR.face, eye, plan[side], side === "left" ? 1 : -1,
    );
    const heights: number[] = [];
    // Intersect the finished world curve independently of its fitted phases.
    for (let i: number = 0; i < 128; i++) {
      let a: number = 2 * Math.PI * i / 128;
      let b: number = 2 * Math.PI * (i + 1) / 128;
      const sign: boolean = humanLoftApertureEvaluate(aperture, a)[2] < eye.centre[2];
      if ((humanLoftApertureEvaluate(aperture, b)[2] < eye.centre[2]) === sign) continue;
      for (let step: number = 0; step < 48; step++) {
        const mid: number = (a + b) / 2;
        if ((humanLoftApertureEvaluate(aperture, mid)[2] < eye.centre[2]) === sign) a = mid;
        else b = mid;
      }
      heights.push(humanLoftApertureEvaluate(aperture, a)[1]);
    }
    assert.equal(heights.length, 2);
    assert.ok(Math.abs(Math.abs(heights[0]! - heights[1]!) - expected.palpebralFissureHeight) < 1e-9);
    const chord: number = V.distance(landmarks.endocanthion![side], landmarks.exocanthion[side]);
    assert.ok(Math.abs(chord - expected.palpebralFissureLength) < 1e-9);
    // A sampled near-extreme can have the correct chord but still leave
    // some of the continuous lid outside its claimed canthus.
    for (const phase of plan[side].canthalPhases!) {
      const low = humanLoftApertureEvaluate(aperture, phase - 1e-5);
      const high = humanLoftApertureEvaluate(aperture, phase + 1e-5);
      assert.ok(Math.abs(high[2] - low[2]) < 1e-12);
    }
  }
});
