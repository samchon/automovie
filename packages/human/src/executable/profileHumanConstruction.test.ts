import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { inspectHumanStageMesh } from "../internal/test/stage-witness/inspectHumanStageMesh";
import { HUMAN_CAST } from "./capture/people/HUMAN_CAST";
import { profileHumanConstruction } from "./profileHumanConstruction";

test("each fresh adult construction draws the complete shell through the last normal", () => {
  const waist = HUMAN_CAST.hana!.parameters.body.anatomy!.waistCircumference!;
  const fresh = (added: number) => {
    const phases: string[] = [];
    const result = profileHumanConstruction(AutoMovieCompiler, (name) => phases.push(name), added);
    assert.deepEqual(phases, [
      "preparation", "surface", "human.surfaceMeasures", "human.surfaceHead", "human.sketchSkin",
      "human.fitTrunk", "human.sketchFace", "human.sketchBody",
      "human.faceStations", "human.oralLining", "human.buildSurface", "human.prepareField",
      "human.buildCharts", "human.contour", "human.finalize", "human.sealLips", "human.sealedClearance",
      "human.registerSurface", "trim", "normals", "materialized",
    ]);
    assert.deepEqual(result.diagnostics.filter(({ node }) => node === "skin"), []);
    assert.equal(result.input.body.anatomy!.waistCircumference, waist + added);
    assert.equal(result.input.appearance, undefined);
    assert.equal(result.input.pigmentation, undefined);
    assert.ok(result.boundaries && result.openBoundaries);
    for (const name of ["floor", "lip.upper", "lip.lower", "index.web", "bigtoe.bank.first.right"])
      assert.ok(result.boundaries[name] && result.openBoundaries.has(name), name);
    for (const suffix of ["", ".right"]) {
      // The wrist tapes can exchange spatial order. Each must still use
      // its own closed ring, as must the two poles around the knee.
      for (const group of [
        ["wrist", "palmWrist", "knuckle", "palm"],
        ["lowerThigh", "knee", "lowerPatella", "tibialTuberosity", "calf"],
      ]) {
        const used = new Set<number>();
        for (const part of group) {
          const name = part + suffix;
          const rows = result.boundaries[name];
          assert.ok(rows && rows.length >= 3 && !result.openBoundaries.has(name), name);
          for (const v of rows) {
            assert.ok(!used.has(v), `${name} reused physical row ${v}`);
            used.add(v);
          }
        }
      }
    }
    assert.equal(result.positions.length, result.normals.length);
    assert.equal(new Set(result.indices).size, result.positions.length / 3);
    return result;
  };
  const first = fresh(0);
  const report = inspectHumanStageMesh("sealedTrimmed", first, {
    expectedComponents: 1, expectedEuler: 2,
    boundaries: Object.keys(first.boundaries!).map((name) => ({
      name, side: name.endsWith(".right") ? "right" : "midline",
      closed: !first.openBoundaries!.has(name),
    })),
  });
  assert.deepEqual(report.findings, []);
  const edit = fresh(1);
  assert.notDeepEqual(edit.positions, first.positions);
  const undo = fresh(0);
  for (const field of ["positions", "indices", "normals", "boundaries", "input"] as const)
    assert.notEqual(undo[field], first[field], field);
  assert.deepEqual(undo, first);
  assert.equal(HUMAN_CAST.hana!.parameters.body.anatomy!.waistCircumference, waist);
});
