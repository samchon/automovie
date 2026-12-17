import { AutoMovieCoreGarmentCompiler } from "@automovie/core";
import type { IAutoMovieGarmentSection } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import { declareSkirtFromSections } from "./declareSkirtFromSections";

/** Synthetic four-arc control, in metres. */
const waist: IAutoMovieGarmentSection = {
  center: { x: 0, y: 1, z: 0 },
  frontLeft: 0.17,
  frontRight: 0.174,
  backLeft: 0.186,
  backRight: 0.19,
};
const hip: IAutoMovieGarmentSection = {
  center: { x: 0, y: 0.8, z: 0 },
  frontLeft: 0.23,
  frontRight: 0.238,
  backLeft: 0.25,
  backRight: 0.258,
};
const style: Skirt.IStyle = {
  frontLeft: { waistEase: 0, hipEase: 0, centre: 0.08, depth: 0.1 },
  frontRight: { waistEase: 0, hipEase: 0, centre: 0.09, depth: 0.1 },
  backLeft: { waistEase: 0, hipEase: 0, centre: 0.1, depth: 0.12 },
  backRight: { waistEase: 0, hipEase: 0, centre: 0.11, depth: 0.12 },
  length: 0.5,
  flare: 0.04,
  density: 0.2,
  spacing: 0.08,
};

describe("declareSkirtFromSections", (): void => {
  it("leaves a sewn skirt open at the waist and the hem alone", (): void => {
    const cut = AutoMovieCoreGarmentCompiler.cut(
      declareSkirtFromSections(waist, hip, style),
    );
    assert.ok(cut.success);
    assert.equal(cut.value.topology!.rims.length, 2);
  });
});
