import type { IAutoMovieAdmitBicubicAtlas, IAutoMovieBicubicAtlasGeometry } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { admitBicubicAtlas } from "./admitBicubicAtlas";

/** One affine unit-square patch over a 4 x 4 control grid, plus two spare controls. */
const plane = (): IAutoMovieBicubicAtlasGeometry => ({
  type: "bicubic-atlas",
  topologyDomain: "generic-plane",
  controls: [
    ...Array.from({ length: 16 }, (_: unknown, i: number): { x: number; y: number; z: number } => ({ x: (i % 4) / 3, y: Math.floor(i / 4) / 3, z: 0 })),
    { x: 5, y: 5, z: 5 },
    { x: 6, y: 6, z: 6 },
  ],
  patches: [{ id: "plane", controlIds: Array.from({ length: 16 }, (_: unknown, i: number): number => i) }],
  tolerance: 0.001,
  maxCells: 16,
  maxVertices: 128,
});

describe("admitBicubicAtlas", () => {
  test("keeps a valid patch and lists only the controls it uses", () => {
    const admitted: IAutoMovieAdmitBicubicAtlas.IResult = admitBicubicAtlas(plane());
    assert.deepEqual(admitted, {
      patches: [0],
      controls: Array.from({ length: 16 }, (_: unknown, i: number): number => i),
      diagnostics: [],
      boundaryAuthorities: [],
      boundaryBindings: [],
    });
  });

  test("omits invalid patches, unrepresentable controls and their dependants with diagnostics", () => {
    const atlas: IAutoMovieBicubicAtlasGeometry = plane();
    atlas.controls[16] = { x: 1e306, y: 0, z: 0 };
    atlas.patches.push(
      { id: "plane", controlIds: atlas.patches[0]!.controlIds },
      { id: "short", controlIds: [0, 1, 2] },
      { id: "bad", controlIds: [16, ...atlas.patches[0]!.controlIds.slice(1)] },
    );
    const admitted: IAutoMovieAdmitBicubicAtlas.IResult = admitBicubicAtlas(atlas);
    assert.deepEqual(admitted.patches, [0]);
    assert.deepEqual(admitted.diagnostics, [
      "Unrepresentable model-metre coefficient at controls[16]",
      "Omitted structurally invalid patch at patches[1]",
      "Omitted structurally invalid patch at patches[2]",
      "Omitted structurally invalid patch at patches[3]",
    ]);
  });

  test("keeps a bound boundary authority's controls and drops an invalid binding's patch", () => {
    const atlas: IAutoMovieBicubicAtlasGeometry = plane();
    atlas.boundaryAuthorities = [{ id: "seam", controlIds: [0, 1, 2, 17] }];
    atlas.boundaryBindings = [{ patch: "plane", side: 0, authority: "seam", normalFan: "fan", start: 0, end: 1 }];
    const bound: IAutoMovieAdmitBicubicAtlas.IResult = admitBicubicAtlas(atlas);
    assert.deepEqual(bound.boundaryAuthorities, atlas.boundaryAuthorities);
    assert.equal(bound.boundaryBindings.length, 1);
    assert.deepEqual(bound.controls, [...Array.from({ length: 16 }, (_: unknown, i: number): number => i), 17]);
    // A binding whose start equals its end omits its patch and leaves the authority unused.
    atlas.boundaryBindings = [{ ...atlas.boundaryBindings[0]!, end: 0 }];
    const omitted: IAutoMovieAdmitBicubicAtlas.IResult = admitBicubicAtlas(atlas);
    assert.deepEqual([omitted.patches, omitted.boundaryAuthorities, omitted.boundaryBindings], [[], [], []]);
    assert.deepEqual(omitted.diagnostics, ["Omitted incident patch for invalid canonical boundary binding plane:0"]);
  });

  test("reports empty input and source-fit metadata", () => {
    assert.deepEqual(admitBicubicAtlas({ ...plane(), patches: [] }).diagnostics, [
      "No declared bicubic patches; empty generated geometry is incomplete and has no source fallback",
    ]);
    const fit = (sourceFit: IAutoMovieBicubicAtlasGeometry["sourceFit"]): string[] => admitBicubicAtlas({ ...plane(), sourceFit }).diagnostics;
    assert.deepEqual(fit({ qualified: false, maximumResidual: 0.5, diagnostics: ["coarse"], unqualifiedPatches: ["plane"] }), [
      "source-fit: coarse",
      "source-fit unqualified; 1 affected patches remain display candidates",
    ]);
    assert.deepEqual(fit({ qualified: true, maximumResidual: -1, diagnostics: [], unqualifiedPatches: [] }), [
      "Malformed source-fit qualification metadata; structural geometry remains displayable",
    ]);
  });

  test("refuses a blank domain and nonpositive or unrepresentable budgets", () => {
    for (const patch of [{ topologyDomain: " " }, { tolerance: 0 }, { tolerance: 1e306 }, { maxCells: 0 }, { maxVertices: 2 }])
      assert.throws(() => admitBicubicAtlas({ ...plane(), ...patch }), /positive tolerance representable in millimetres/);
  });
});
