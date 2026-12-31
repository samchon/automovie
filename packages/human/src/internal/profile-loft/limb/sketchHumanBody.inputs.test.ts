import type { IAutoMovieHumanBodyMeasures, IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanApproximation } from "../../test/skin-rig/humanApproximation";
import { HUMAN_CAPTURE_PEOPLE } from "../../../executable/capture/HUMAN_CAPTURE_PEOPLE";
import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { M_FINISHED_PARAMETERS } from "../../../executable/capture/people/M_FINISHED_PARAMETERS";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { createHumanParameterExample } from "../../test/people/createHumanParameterExample";
import { HUMAN_SKETCH_MEASURES } from "../../test/skin-rig/HUMAN_SKETCH_MEASURES";
import { drawHumanTestBody } from "../../test/skin-rig/drawHumanTestBody";
import { flankHumanRibs } from "../../test/skin-rig/flankHumanRibs";
import { readHumanOutlineSupport } from "../../test/skin-rig/readHumanOutlineSupport";
import { readHumanSkinMeasures } from "../../test/skin-rig/readHumanSkinMeasures";
import { stackHumanSketches } from "../../test/skin-rig/stackHumanSketches";
import { floorHumanChin } from "../face/floorHumanChin";
import { sketchHumanSkin } from "../sketchHumanSkin";
import { sliceHumanSkin } from "./sliceHumanSkin";
import { tapeHumanPoints } from "./tapeHumanPoints";

type Input = readonly [name: string, params: IAutoMovieHumanParameters];

/** The finished capture people, each with the one whose body, head, hands and feet it keeps. */
const FINISHED: readonly (readonly [name: string, finished: IAutoMovieHumanParameters, plain: IAutoMovieHumanParameters])[] = [
  ["f1-finished", HUMAN_CAPTURE_PEOPLE["f1-finished"]!.parameters, HUMAN_CAPTURE_PEOPLE.f1!.parameters],
  ["f-finished", HUMAN_CAPTURE_PEOPLE["f-finished"]!.parameters, HUMAN_CAPTURE_PEOPLE["f-average"]!.parameters],
  ["m-finished", M_FINISHED_PARAMETERS, HUMAN_CAPTURE_PEOPLE["m-average"]!.parameters],
];

/** Every other person that the package is tested, captured or shown with. */
const INPUTS: readonly Input[] = [
  ...Object.entries(HUMAN_TEST_PEOPLE).map(([name, { params }]): Input => [name, params]),
  ...(["f1", "f-average", "m-average"] as const).map((name): Input => [name, HUMAN_CAPTURE_PEOPLE[name]!.parameters]),
  ["example", createHumanParameterExample()],
  ...Object.entries(HUMAN_CAST).map(([name, { parameters }]): Input => [name, parameters]),
];

/** The suite beside this one measures these on the same sections. */
const MEASURED: ReadonlySet<string> = new Set(["child", "averageWoman", "largeMan", "eli", "mai", "alex"]);

/**
 * The sections of a body run into each other where the skin joins them. The walls of the head inside
 * the trunk would count in the line of the back, so the suite beside this one takes both on the trunk.
 */
const JOINED: ReadonlySet<string> = new Set(["acrossBackShoulderWidth", "backNeckToWaist"]);

test.each(FINISHED)("a finish keeps the sizes of %s", (_, finished, plain): void => {
  for (const part of ["body", "head", "extremities"] as const)
    assert.deepEqual(finished[part], plain[part], part);
});

test.each(INPUTS)("resolution retains every stated measure of %s", (_, params): void => {
  const resolved: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(params);
  const { anatomy } = params.body;
  assert.deepEqual(Object.fromEntries(Object.keys(anatomy).map((key) => [key, resolved[key as keyof typeof resolved]])), anatomy);
});

function drawSurvey(params: IAutoMovieHumanParameters) {
  const joints: ReturnType<typeof humanCanonicalJointsOf> = humanCanonicalJointsOf(params);
  const stated: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(params);
  const head: ReturnType<typeof humanHeadAnatomyResolve> = humanHeadAnatomyResolve(params, stated);
  const { sketches, notes } = sketchHumanSkin(
    joints, stated, head, undefined, undefined, undefined, undefined, undefined, undefined, undefined, params.extremities?.legs,
  );
  return { joints, stated, head, sketches, notes };
}

test.each(["left", "right"] as const)("the %s knee joint and its skin tape rise together", (side) => {
  const { params } = HUMAN_TEST_PEOPLE.averageMan;
  const { midpatellaHeight } = humanBodyAnatomyResolve(params);
  const rise = 10;
  const raised = { midpatellaHeight: midpatellaHeight + rise };
  const legs = side === "left" ? { left: raised, right: {} } : { left: {}, right: raised };
  const person = {
    ...params, body: { ...params.body, anatomy: { ...params.body.anatomy, midpatellaHeight } },
    extremities: { ...params.extremities, legs },
  };
  const { joints, stated, sketches } = drawSurvey(person);
  const opposite = side === "left" ? "right" : "left";
  assert.ok(humanApproximation.size(joints[side + "LowerLeg"]![1] - joints[opposite + "LowerLeg"]![1], rise));
  const partial = drawHumanTestBody(person, undefined, "leg");
  for (const own of ["left", "right"] as const) {
    const key = own === "left" ? "leg" : "leg.right";
    const height = midpatellaHeight + (own === side ? rise : 0);
    const leg = sketches[key]!;
    // Evaluate the rounded centre line independently on the two half bones around the knee.
    const hip = joints[own + "UpperLeg"]![1];
    const knee = joints[own + "LowerLeg"]![1];
    const ankle = joints[own + "Foot"]![1];
    assert.ok(leg.places?.some((place) => {
      const t = place - 0.5;
      const y = knee + ((hip - knee) * (1 - t) ** 2 + (ankle - knee) * t ** 2) / 2;
      return t >= 0 && t <= 1 && Math.abs(y - height) < 1e-9;
    }), `${own} knee tape missing at ${height}`);
    const girth = tapeHumanPoints(sliceHumanSkin(height, [leg.rows], []));
    assert.ok(humanApproximation.size(girth, stated.kneeCircumference), JSON.stringify({ own, height, girth }));
    assert.deepEqual(partial.sketches[key]?.places, leg.places);
  }
  assert.deepEqual(sketches["foot.right"], sketches.foot);
});

test.each(INPUTS.filter(([name]) => !MEASURED.has(name)))("the sections of %s have the sizes of its survey", (_, params): void => {
  const { joints, stated, head, sketches, notes } = drawSurvey(params);
  const sections = new Map<string, string>();
  const chin = floorHumanChin(joints.leftEye!, stated, head);
  const read = readHumanSkinMeasures({
    ...stackHumanSketches(sketches), joints, stated, sections, chin, flanks: flankHumanRibs(joints, stated, chin),
    onBust: (height) => {
      // Keep the original columns beside the cut on the rounded surface.
      // A nearer column need not be the point reached by the neck tape.
      const trunk = sketches.trunk!;
      const support = readHumanOutlineSupport({ trunk }, height, 90);
      const median = trunk.rows.map((row) => row[row.length / 2]!);
      const end = median.findIndex(([, y], i) => i > 0 && y >= height && median[i - 1]![1] < height);
      sections.set("chest columns", JSON.stringify({ height, support, median: end > 0 ? median.slice(end - 1, end + 1) : [] }));
    },
  });
  const wrong: string[] = (Object.keys(stated) as (keyof typeof stated)[]).flatMap((key) => {
    const asked = stated[key];
    if (key === "sex" || JOINED.has(key) || typeof asked !== "number") return [];
    const value = read[key];
    if (typeof value !== "number")
      return !HUMAN_SKETCH_MEASURES.has(key) && typeof value === "string" && value.trim().length > 0
        ? [] : [`${key}: ${asked.toFixed(1)} asked, ${value} read`];
    return !humanApproximation.size(value, asked)
      ? [`${key}: ${asked.toFixed(1)} asked, ${value.toFixed(1)} read`]
      : [];
  });
  assert.deepEqual(wrong, [], wrong.length ? [
    ...wrong,
    ...Array.from(sections, ([name, value]) => `cut ${name} ${value}`),
    ...notes.map(({ node, detail }) => `fit ${node} ${detail}`),
  ].join("\n") : undefined);
});
