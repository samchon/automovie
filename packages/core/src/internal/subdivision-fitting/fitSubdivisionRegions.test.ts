import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFitSubdivisionRegions, IAutoMovieSubdivisionCage } from "@automovie/interface";

import { fitSubdivisionRegions } from "./fitSubdivisionRegions";

const CAGE: IAutoMovieSubdivisionCage = {
  positions: [0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0],
  faces: [[0, 1, 2, 3]],
  uvs: [0, 0, 1, 0, 1, 1, 0, 1],
  uvFaces: [[0, 1, 2, 3]],
};
const common: IAutoMovieFitSubdivisionRegions.IProps = { cage: CAGE, regions: [] };
const region: IAutoMovieFitSubdivisionRegions.IRegion = {
  faces: new Set([0]),
  anchors: new Set([0, 1, 2, 3]),
  samples: new Map(),
  limitTargets: new Map(),
};

describe("fitSubdivisionRegions", () => {
  test("refines a cage without regions to 4^levels quads with no equality error", () => {
    const plain: IAutoMovieFitSubdivisionRegions.IResult = fitSubdivisionRegions(common);
    assert.equal(plain.level.parameterFaces.length / 4, 16);
    assert.equal(plain.maximumEqualityError, 0);
    for (const levels of [3, 6]) assert.equal(fitSubdivisionRegions({ ...common, levels }).level.parameterFaces.length / 4, 4 ** levels);
  });

  test("leaves a fully anchored region where plain refinement puts it, with finite UVs", () => {
    const plain: IAutoMovieFitSubdivisionRegions.IResult = fitSubdivisionRegions(common);
    const fitted: IAutoMovieFitSubdivisionRegions.IResult = fitSubdivisionRegions({ ...common, regions: [region], levels: 2 });
    fitted.level.positions.forEach((value: number, i: number): void => assert.ok(Math.abs(value - plain.level.positions[i]!) <= 1e-12, `${i}: ${value}`));
    const uvs = fitted.level.uvs;
    assert.ok(uvs !== undefined && uvs !== null && uvs.length > 0);
    for (const uv of uvs) assert.ok(uv >= -1e-12 && uv <= 1 + 1e-12, `${uv}`);
    assert.ok(fitted.maximumEqualityError <= 1e-12);
  });

  test("refuses invalid depth, faces, constraints and overflowing arithmetic", () => {
    for (const levels of [1, 7]) assert.throws(() => fitSubdivisionRegions({ ...common, levels }), /integer from 2 to 6/);
    assert.throws(() => fitSubdivisionRegions({ ...common, regions: [{ ...region, faces: new Set([1]) }] }), /disjoint valid source faces/);
    assert.throws(() => fitSubdivisionRegions({ ...common, regions: [region, region] }), /disjoint valid source faces/);
    assert.throws(() => fitSubdivisionRegions({ ...common, regions: [{ ...region, faces: new Set() }] }), /must contain a face/);
    assert.throws(() => fitSubdivisionRegions({ ...common, regions: [{ ...region, anchors: new Set([4]) }] }), /outside its source vertices/);
    assert.throws(
      () => fitSubdivisionRegions({ ...common, cage: { ...CAGE, positions: [1.2e308, 0, 0, 1.3e308, 0, 0, 1.3e308, 1, 0, 1.2e308, 1, 0] } }),
      /subdivision arithmetic must remain finite/,
    );
  });
});
