import {
  AutoMovieGeometryRigReadingOperations,
  AutoMovieGeometrySurfaceLineOperations,
} from "@automovie/geometry";
import type { IAutoMovieRigSolidMesh } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { createBlockRig } from "../test/trial/createBlockRig";
import { checkRigLinks } from "./checkRigLinks";

test("admission checks each surface without preparing the line reader", () => {
  const block = createBlockRig({ id: "sample", half: { x: 1, y: 1, z: 1 }, mass: 1, sites: [] });
  let transforms = 0;
  const hull = {
    kind: "hull" as const, id: "volume", material: "surface",
    transform: {
      get position() { ++transforms; return TRIAL_ORIGIN.position; },
      rotation: TRIAL_ORIGIN.rotation,
    },
    points: [TRIAL_ORIGIN.position, { x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }],
  };
  const positions = Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0);
  for (const end of [2, 3]) {
    let vertices = 0;
    const mesh: IAutoMovieRigSolidMesh = {
      kind: "mesh", id: "sheet", material: "surface", transform: TRIAL_ORIGIN,
      get positions() { ++vertices; return positions; },
      indices: Uint32Array.of(0, 1, end), closed: false,
    };
    const rig = { ...block, links: [{ ...block.links[0]!, solids: [hull, mesh] }] };
    const report = AutoMovieGeometryRigReadingOperations.openReport("AutoMovieKinematicsRigAdmission.admit");
    const { layout } = AutoMovieGeometryRigReadingOperations.readRigLaws(rig, report);
    vertices = 0;
    transforms = 0;
    checkRigLinks(layout, report);
    assert.equal(transforms, 0);
    // One validation of the triangle indices and, only for valid ones,
    // one reading of the shared faces for both lines and gaps.
    assert.equal(vertices, end === 2 ? 2 : 1);
    assert.deepEqual(report.errors.map(({ segments }) => segments),
      end === 2 ? [] : [["links", 0, "solids", 1, "indices", 0]]);
  }
  assert.ok(AutoMovieGeometrySurfaceLineOperations.prepareSurfaceLine(hull).success);
  assert.ok(transforms > 0);
});

test("admission checks empty and zero-area meshes before reading any surface", () => {
  const block = createBlockRig({ id: "sample", half: { x: 1, y: 1, z: 1 }, mass: 1, sites: [] });
  let visits = 0;
  const solids: IAutoMovieRigSolidMesh[] = [true, false].map((empty) => ({
    kind: "mesh", id: empty ? "empty" : "flat", material: "surface", transform: TRIAL_ORIGIN, closed: false,
    get positions() {
      ++visits;
      return empty ? new Float64Array() : Float64Array.of(0, 0, 0, 1, 0, 0, 2, 0, 0);
    },
    indices: empty ? new Uint32Array() : Uint32Array.of(0, 1, 2),
  }));
  const report = AutoMovieGeometryRigReadingOperations.openReport("AutoMovieKinematicsRigAdmission.admit");
  const { layout } = AutoMovieGeometryRigReadingOperations.readRigLaws({ ...block, links: [{ ...block.links[0]!, solids }] }, report);
  visits = 0;
  checkRigLinks(layout, report);
  assert.equal(visits, 2);
  assert.deepEqual(report.errors.map(({ segments, reason }) => [segments, reason]), [
    [["links", 0, "solids", 0, "positions"], "The list has 0 numbers."],
    [["links", 0, "solids", 0, "indices"], "The list has 0 numbers."],
    [["links", 0, "solids", 1, "indices"], "Every triangle of the mesh has zero area, so it has no surface."],
  ]);
});
