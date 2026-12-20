import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieHumanBodyLaw } from "../../../generation/anatomy/AutoMovieHumanBodyLaw";
import { AutoMovieHumanEyeGlobe } from "../../../generation/head/eye/AutoMovieHumanEyeGlobe";
import { AutoMovieHumanEyelid } from "../../../generation/head/eye/AutoMovieHumanEyelid";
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
    const uniform = AutoMovieHumanEyelid.create(aperture, eye);
    assert.equal(uniform.samples.length, AutoMovieHumanEyelid.SAMPLES);
    for (const [i, sample] of uniform.samples.entries())
      assert.equal(sample.phase, (2 * Math.PI * i) / AutoMovieHumanEyelid.SAMPLES);
    const lid = AutoMovieHumanEyelid.columns(aperture, eye);
    for (const [index, column] of lid.columns.entries()) {
      const next: number = lid.columns[index + 1]?.phase ?? 2 * Math.PI;
      assert.ok(next > column.phase);
      assert.ok(next - column.phase <= 2 * Math.PI / AutoMovieHumanEyelid.SAMPLES);
      assert.ok(Math.abs(V.norm(column.tangent) - 1) < 1e-12);
    }
    const contactChord: number = V.distance(
      lid.columns[lid.medial]!.contact,
      lid.columns[lid.lateral]!.contact,
    );
    assert.ok(Math.abs(contactChord - expected.palpebralFissureLength) < 1e-9);
    const pupil = lid.columns.filter(({ contact }) => Math.abs(contact[2] - eye.centre[2]) < 1e-9);
    assert.equal(pupil.length, 2);
    const height: number = Math.abs(pupil[0]!.contact[1] - pupil[1]!.contact[1]);
    assert.ok(Math.abs(height - expected.palpebralFissureHeight) < 1e-9);
    // A sampled near-extreme can have the correct chord but still leave
    // some of the continuous lid outside its claimed canthus.
    for (const phase of plan[side].canthalPhases!) {
      const low = humanLoftApertureEvaluate(aperture, phase - 1e-5);
      const high = humanLoftApertureEvaluate(aperture, phase + 1e-5);
      assert.ok(Math.abs(high[2] - low[2]) < 1e-12);
    }
  }
});

test("the projected lid strip keeps its winding and every outer edge clears the globe", (): void => {
  const radius: number = AutoMovieHumanEyeGlobe.dimensions.radial + AutoMovieHumanEyelid.rule.clearance;
  for (const [width, height] of [[10, 3], [10, 20], [32, 9], [50, 3], [50, 20]] as const) {
    const params = structuredClone(M_AVERAGE.params);
    params.head.face.eyePair.left.palpebralFissureLength = width;
    params.head.face.eyePair.left.palpebralFissureHeight = height;
    const head = AutoMovieHumanBodyLaw.prepareSources(params).headSource();
    assert.ok(head.success);
    const { source, eyes } = head.value;
    const eye = eyes.find((candidate) => candidate.side === "left")!;
    const plan = source.tapeInvariant.plan;
    const aperture = AutoMovieHumanHeadEyeMargin.margin(
      plan, HUMAN_HEAD_PRIOR_PRIOR.face, eye, plan.left, 1,
    );
    const lid = AutoMovieHumanEyelid.columns(aperture, eye);
    const inner = lid.columns.map(({ contact }) => V.sub(contact, lid.globe.centre));
    const outer = lid.columns.map(({ outward }, i) => V.add(inner[i]!, V.scale(outward, lid.reaches[i]!)));
    for (const [i, start] of outer.entries()) {
      const j: number = (i + 1) % outer.length;
      const a = inner[i]!;
      const b = inner[j]!;
      const edge = V.sub(outer[j]!, start);
      // Project onto the frontal plane, then find the closest point on
      // the actual straight edge, independently of the construction.
      const lengthSquared: number = edge[1] ** 2 + edge[2] ** 2;
      assert.ok(lengthSquared > 0);
      const t: number = Math.min(1, Math.max(0, -(start[1] * edge[1] + start[2] * edge[2]) / lengthSquared));
      const distance: number = Math.hypot(start[1] + t * edge[1], start[2] + t * edge[2]);
      assert.ok(distance >= radius - 1e-9, `${width} by ${height} edge ${i} clears only ${distance} mm`);
      assert.ok(V.cross(V.sub(start, a), V.sub(b, a))[0] < 0);
      assert.ok(V.cross(edge, V.sub(b, start))[0] < 0);
    }
  }
});
