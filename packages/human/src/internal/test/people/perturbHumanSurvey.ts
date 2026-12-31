import type { IAutoMovieHumanBodyMeasures, IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { drawHumanTestHips } from "../skin-rig/drawHumanTestHips";
import { readHumanSketchLandmarks } from "../skin-rig/readHumanSketchLandmarks";

/** Ask for alternate calipers and tapes beside the prediction on both sides of a skin join. */
export function perturbHumanSurvey(
  person: IAutoMovieHumanParameters,
): IAutoMovieHumanBodyMeasures & Required<Pick<IAutoMovieHumanBodyMeasures, "highHipCircumference" | "forearmBreadth" | "forearmDepth">> {
  const known: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(person);
  const highHip = (): number => {
    const joints = humanCanonicalJointsOf(person);
    const sketches = drawHumanTestHips(
      joints, known, humanHeadAnatomyResolve(person, known), undefined, undefined, person.extremities?.legs,
    );
    return readHumanSketchLandmarks(sketches, joints, known).highHip;
  };
  // Perry et al. 2021 (Front. Robot. AI 8:576783, Table 3) give the half axes of six forearms.
  // The survey predicts no high hip, so its change starts from the one the person is drawn with.
  // The shoulder width has a test of its own.
  const usual: ReturnType<typeof perturbHumanSurvey> = {
    ...known,
    highHipCircumference: known.highHipCircumference ?? highHip(),
    forearmBreadth: 2 * 0.1749 * known.forearmCircumference,
    forearmDepth: 2 * 0.1365 * known.forearmCircumference,
  };
  const stated: typeof usual = { ...usual };
  (Object.keys(usual) as (keyof typeof usual)[]).forEach((name, i) => {
    if (name !== "sex" && /Circumference|Breadth|Depth/u.test(name)) {
      const value = usual[name];
      if (value !== undefined) stated[name] = value * (i % 2 ? 1.03 : 0.97);
    }
  });
  // A taut line round a breadth and a depth is no shorter than twice their diagonal and no
  // longer than their rectangle. Beyond these no body has all three, and the survey asks for none.
  for (const [girth, breadth, depth] of [
    ["chestCircumference", "chestBreadth", "chestDepth"], ["waistCircumference", "waistBreadth", "waistDepth"],
    ["hipCircumference", "hipBreadth", "buttockDepth"], ["wristCircumference", "wristSkinBreadth", "wristDepth"],
    ["forearmCircumference", "forearmBreadth", "forearmDepth"],
  ] as const) {
    const [around, across, through] = [stated[girth], stated[breadth], stated[depth]];
    assert.ok(2 * Math.sqrt(across * across + through * through) <= around && around <= 2 * (across + through),
      `No section has ${girth} ${around}, ${breadth} ${across} and ${depth} ${through}.`);
  }
  return stated;
}
