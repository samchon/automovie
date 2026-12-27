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

test("both marks follow the midpoint when either eye changes in depth or breadth", (): void => {
  const { interpupillaryDistance: _fixed, ...head } = parameters.head;
  const { face } = head;
  // The limbus has radius 5 mm on a globe of radius 13 mm. Of each 25
  // extra axial millimetres, 13 lie behind the centre and 12 ahead.
  const globe = { diameter: 26, irisDiameter: 10, axialLength: 24 };
  const eye = { ...face.eyePair.left, palpebralFissureLength: 28 };
  const read = (side: "left" | "right", length: number, axialLength: number): IHumanFaceMarks => {
    const marks = humanFaceMarks({ ...parameters, head: { ...head, face: {
      ...face,
      eyeGlobe: { left: globe, right: globe, [side]: { ...globe, axialLength } },
      eyePair: { left: eye, right: eye, [side]: { ...eye, palpebralFissureLength: length } },
    } } });
    assert.ok(marks);
    return marks;
  };
  const base = read("left", 28, 24);
  for (const side of ["left", "right"] as const)
    for (const [length, axial, across, forward] of [
      [30, 24, 0.5, 0], [28, 26, 0, 0.48], [30, 26, 0.5, 0.48],
    ] as const) {
      const moved = read(side, length, axial);
      for (const mark of ["ear", "nose"] as const) {
        const sign: number = side === "left" ? -1 : 1;
        assert.ok(nclose(moved[mark].x - base[mark].x, sign * across / 1000, 1e-12));
        assert.equal(moved[mark].y, base[mark].y);
        assert.ok(nclose(moved[mark].z - base[mark].z, forward / 1000, 1e-12));
      }
    }
});

test("measures that contradict each other place nothing", (): void => {
  assert.equal(humanFaceMarks({ ...parameters, head: { ...parameters.head, tragionNasionDepth: 1 } }), null);
});
