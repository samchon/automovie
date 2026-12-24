import type {
  IAutoMovieMaterial,
  IAutoMoviePerformanceReader,
  IAutoMovieSoftBodySurface,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import {
  type ITextileSourceInput,
  type TextileSoftDomain,
  prepareTakeTextiles,
} from "./prepareTakeTextiles";

function makeSurface(domain: string, step: number, y: number): IAutoMovieSoftBodySurface {
  return {
    domain,
    step,
    mesh: {
      positions: [0, y, 0, 1, y, 0, 0, y, 1],
      normals: [0, 1, 0, 0, 1, 0, 0, 1, 0],
      indices: [0, 1, 2],
      uvs: [0, 0, 1, 0, 0, 1],
      skin: null,
    },
    bounds: {
      min: { x: 0, y, z: 0 },
      max: { x: 1, y, z: 1 },
    },
  };
}

function makeLatticeProp(
  id: string,
  columns: number,
  thickness?: number,
): { readonly id: string; readonly soft: TextileSoftDomain } {
  return {
    id,
    soft: {
      type: "lattice",
      lattice: { columns },
      ...(thickness === undefined ? {} : { contact: { thickness } }),
    },
  };
}

/**
 * Deterministic unit coverage of `prepareTakeTextiles`:
 *
 * 1. Consumes compiler-provided `cloth` surfaces directly from `sample.effects`
 *    with a single opening probe read across multiple textiles and zero extra
 *    `read` calls during frame recording.
 * 2. Refuses missing compiled cloth surfaces, unsupported soft declarations,
 *    and 1-column cords without physical contact thickness.
 * 3. Throws when a frame sample omits the compiled cloth surface instead of
 *    projecting particles locally.
 */
describe("prepareTakeTextiles", () => {
  test("consumes compiler cloth effects directly with one opening probe and zero per-frame reads", () => {
    let readCalls = 0;
    const openingEffects: IAutoMoviePerformanceReader.IEffect[] = [
      { type: "cloth", subject: "flag", surface: makeSurface("flag", 0, 1) },
      { type: "cloth", subject: "rope", surface: makeSurface("rope", 0, 2) },
    ];
    const built: ITextileSourceInput = {
      textiles: [
        makeLatticeProp("flag", 4, 0.002),
        makeLatticeProp("rope", 1, 0.01),
      ],
      performance: {
        interval: { start: 0, end: 1 },
        read: () => {
          ++readCalls;
          return { success: true, value: { effects: openingEffects }, warnings: [] };
        },
      },
    };

    const prepared = prepareTakeTextiles(built, [
      { subject: "flag", soft: { staff: "pole" } },
    ], []);
    assert.equal(prepared.success, true);
    assert.equal(readCalls, 1, "one shared opening probe across all textiles");

    const recorder = prepared.value.record();
    assert.equal(recorder.tracks.length, 2);
    assert.deepEqual(recorder.tracks[0]!.replaces, [
      { subject: "flag", part: "panel" },
      { subject: "pole", part: "panel" },
    ]);
    assert.deepEqual(recorder.tracks[1]!.replaces, [{ subject: "rope", part: "line" }]);
    assert.deepEqual(recorder.tracks[1]!.shape, { type: "line", radius: 0.01 });

    recorder.sample(0, openingEffects);
    recorder.sample(0.5, [
      { type: "cloth", subject: "flag", surface: makeSurface("flag", 60, 1.25) },
      { type: "cloth", subject: "rope", surface: makeSurface("rope", 60, 2.5) },
    ]);

    assert.equal(readCalls, 1, "passing sample.effects avoids redundant reader reads");
    assert.deepEqual(recorder.tracks[0]!.topology.indices, [0, 1, 2]);
    assert.equal(recorder.tracks[0]!.frames.length, 2);
    assert.equal(recorder.tracks[0]!.frames[1]!.mesh.positions[1], 1.25);
    assert.equal(recorder.tracks[1]!.frames[1]!.mesh.positions[1], 2.5);
  });

  test("accepts compiler-resolved textile panels, 1-column textile cords, and sewn garment layers", () => {
    const openingEffects: IAutoMoviePerformanceReader.IEffect[] = [
      { type: "cloth", subject: "towel", surface: makeSurface("towel", 0, 1) },
      { type: "cloth", subject: "tug-rope", surface: makeSurface("tug-rope", 0, 1.067) },
      { type: "cloth", subject: "trousers", surface: makeSurface("trousers", 0, 0.9) },
    ];
    const built: ITextileSourceInput = {
      textiles: [
        { id: "towel", soft: { type: "textile", columns: 7 } },
        { id: "tug-rope", soft: { type: "textile", columns: 1 } },
        { id: "trousers", soft: { type: "clothFollow", cloth: { type: "layer" } } },
      ],
      models: new Map([
        ["tug-rope", { dimensions: { length: 3, diameter: 0.02, linearMass: 0.25 } }],
      ]),
      performance: {
        interval: { start: 0, end: 1 },
        read: () => ({ success: true, value: { effects: openingEffects }, warnings: [] }),
      },
    };

    const material: IAutoMovieMaterial = {
      id: "madder", name: null, baseColor: { r: 0.4, g: 0.05, b: 0.04, a: 1, hex: null }, roughness: 0.7,
      metallic: 0, emissive: null, opacity: 1, baseColorTexture: null, doubleSided: true,
    };
    const prepared = prepareTakeTextiles(built, [], [{ subject: "trousers", material }]);
    assert.equal(prepared.success, true);

    const recorder = prepared.value.record();
    assert.equal(recorder.tracks.length, 3);
    assert.deepEqual(recorder.tracks[0]!.replaces, [{ subject: "towel", part: "panel" }]);
    assert.equal(recorder.tracks[0]!.shape, undefined);
    assert.deepEqual(recorder.tracks[1]!.replaces, [{ subject: "tug-rope", part: "line" }]);
    assert.deepEqual(recorder.tracks[1]!.shape, { type: "line", radius: 0.01 });
    assert.deepEqual(recorder.tracks[2]!.replaces, [{ subject: "trousers", part: "panel" }]);
    assert.deepEqual(recorder.tracks[2]!.material, material);
    assert.equal(recorder.tracks[0]!.material, undefined);
  });

  test("refuses missing opening cloth surface, unsupported soft domains, and radius-less cords", () => {
    const built: ITextileSourceInput = {
      textiles: [
        makeLatticeProp("missing-surface", 3),
        makeLatticeProp("thin-cord", 1),
        { id: "diameterless-rope", soft: { type: "textile", columns: 1 } },
        { id: "raw-cord", soft: { type: "cord" } },
      ],
      performance: {
        interval: { start: 0, end: 1 },
        read: () => ({ success: true, value: { effects: [] }, warnings: [] }),
      },
    };

    const prepared = prepareTakeTextiles(built, [], []);
    assert.equal(prepared.success, false);
    assert.equal(prepared.errors.length, 4);
    assert.ok(prepared.errors.some((error) => error.domain === "constraint" && error.location?.subject === "missing-surface" && error.path === "effects"));
    assert.ok(prepared.errors.some((error) => error.domain === "constraint" && error.location?.subject === "thin-cord" && error.path === "soft.contact.thickness"));
    assert.ok(prepared.errors.some((error) => error.domain === "constraint" && error.location?.subject === "diameterless-rope" && error.path === "soft.contact.thickness"));
    assert.ok(prepared.errors.some((error) => error.domain === "constraint" && error.location?.subject === "raw-cord" && error.path === "soft"));
  });

  test("reports missing cloth data during sampling instead of synthesizing a surface", () => {
    const openingEffects: IAutoMoviePerformanceReader.IEffect[] = [
      { type: "cloth", subject: "flag", surface: makeSurface("flag", 0, 1) },
    ];
    const built: ITextileSourceInput = {
      textiles: [makeLatticeProp("flag", 4)],
      performance: {
        interval: { start: 0, end: 1 },
        read: () => ({ success: true, value: { effects: openingEffects }, warnings: [] }),
      },
    };

    const prepared = prepareTakeTextiles(built, [], []);
    assert.equal(prepared.success, true);
    const recorder = prepared.value.record();
    assert.throws(
      () => recorder.sample(0.25, []),
      /Missing compiled cloth surface for flag at 0\.25 s\./u,
    );
  });
});
