import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_LEG_FORM } from "./HUMAN_LEG_FORM";
import { adaptHumanLegForm } from "./adaptHumanLegForm";
import { placeHumanPatella } from "./placeHumanPatella";

test("a compressed shin cannot turn the midpoint into a measured lower patellar pole", () => {
  const joints: AutoMovieVector3Tuple[] = [[90, 900, 0], [90, 500, 0], [90, 100, 0]];
  const body = {
    stature: 1750, calfHeight: 440, midpatellaHeight: 452,
    kneeCircumference: 370, calfCircumference: 360, ankleCircumference: 220,
    thighCircumference: 550, lowerThighCircumference: 400,
  } as Parameters<typeof adaptHumanLegForm>[2];
  const { legStations } = adaptHumanLegForm(HUMAN_LEG_FORM, joints, body);
  const knee = legStations[1.015]!;
  const tuberosity = legStations[1.128]!;
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  assert.ok(knee < tuberosity && (tuberosity - knee) * 400 < 5);
  assert.equal(placeHumanPatella(joints, knee, 452, 100, tuberosity, notes), undefined);
  assert.equal(notes.length, 1);
  assert.equal(notes[0]!.node, "leg");
  assert.match(notes[0]!.detail, /428\.5 mm/u);
  const valid = placeHumanPatella(joints, 1, 500, 100, 1.128, notes);
  assert.ok(valid !== undefined && Math.abs(valid - 1.05875) < 1e-12);
  assert.equal(notes.length, 1);
});
