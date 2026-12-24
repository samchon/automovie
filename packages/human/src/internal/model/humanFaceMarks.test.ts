import { nclose } from "@automovie/config";
import type { IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { F1_PARAMETERS } from "../../executable/F1_PARAMETERS";
import { createRegisteredHumanSurvey } from "../test/people/createRegisteredHumanSurvey";
import type { IHumanFaceMarks } from "./IHumanFaceMarks";
import { humanFaceMarks } from "./humanFaceMarks";

const { parameters } = createRegisteredHumanSurvey({ params: F1_PARAMETERS });

function marksOf(head: Partial<IAutoMovieHumanParameters["head"]>): IHumanFaceMarks {
  const marks: IHumanFaceMarks | null = humanFaceMarks({ ...parameters, head: { ...parameters.head, ...head } });
  assert.ok(marks);
  return marks;
}

test("the nose stands ahead of the eyes and below them, and an ear behind them", (): void => {
  const { nose, ear } = marksOf({});
  assert.ok(nose.x === 0 && nose.y < 0 && nose.z > 0, JSON.stringify(nose));
  assert.ok(ear.x > 0.05 && ear.y < 0 && ear.z < 0, JSON.stringify(ear));
});

test("the ears stand as far apart as they were measured", (): void => {
  for (const bitragionBreadth of [130, 140])
    assert.ok(nclose(2 * marksOf({ bitragionBreadth }).ear.x, bitragionBreadth / 1000, 1e-12));
});

test("measures that contradict each other place nothing", (): void => {
  assert.equal(humanFaceMarks({ ...parameters, head: { ...parameters.head, tragionNasionDepth: 1 } }), null);
});
