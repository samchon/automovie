import type { IAutoMovieHumanBodyMeasures, IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_CAPTURE_PEOPLE } from "../../../executable/capture/HUMAN_CAPTURE_PEOPLE";
import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { M_FINISHED_PARAMETERS } from "../../../executable/capture/people/M_FINISHED_PARAMETERS";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { createHumanParameterExample } from "../../test/people/createHumanParameterExample";
import { HUMAN_SKETCH_MEASURES } from "../../test/skin-rig/HUMAN_SKETCH_MEASURES";
import { readHumanSkinMeasures } from "../../test/skin-rig/readHumanSkinMeasures";
import { stackHumanSketches } from "../../test/skin-rig/stackHumanSketches";
import { floorHumanChin } from "../face/floorHumanChin";
import { sketchHumanSkin } from "../sketchHumanSkin";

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

test.each(INPUTS)("every size that %s states is the one that is drawn", (_, params): void => {
  const resolved: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(params);
  const { anatomy } = params.body;
  assert.deepEqual(Object.fromEntries(Object.keys(anatomy).map((key) => [key, resolved[key as keyof typeof resolved]])), anatomy);
});

test.each(INPUTS.filter(([name]) => !MEASURED.has(name)))("the sections of %s have the sizes of its survey", (_, params): void => {
  const joints: ReturnType<typeof humanCanonicalJointsOf> = humanCanonicalJointsOf(params);
  const stated: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(params);
  const head: ReturnType<typeof humanHeadAnatomyResolve> = humanHeadAnatomyResolve(params, stated);
  const { sketches, notes } = sketchHumanSkin(joints, stated, head);
  const sections = new Map<string, string>();
  const read: ReturnType<typeof readHumanSkinMeasures> =
    readHumanSkinMeasures({ ...stackHumanSketches(sketches), joints, stated, sections, chin: floorHumanChin(joints.leftEye!, stated, head) });
  const wrong: string[] = (Object.keys(stated) as (keyof typeof stated)[]).flatMap((key) => {
    const asked = stated[key];
    if (key === "sex" || JOINED.has(key) || typeof asked !== "number") return [];
    const value = read[key];
    if (typeof value !== "number")
      return !HUMAN_SKETCH_MEASURES.has(key) && typeof value === "string" && value.trim().length > 0
        ? [] : [`${key}: ${asked.toFixed(1)} asked, ${value} read`];
    return !(Math.abs(value - asked) <= Math.max(2, 0.005 * asked))
      ? [`${key}: ${asked.toFixed(1)} asked, ${value.toFixed(1)} read`]
      : [];
  });
  assert.deepEqual(wrong, [], wrong.length ? [
    ...wrong, ...notes.map(({ node, detail }) => `fit ${node} ${detail}`),
    ...Array.from(sections, ([name, value]) => `cut ${name} ${value}`),
  ].join("\n") : undefined);
});
