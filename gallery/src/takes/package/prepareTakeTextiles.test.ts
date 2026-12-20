import type {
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

    const prepared = prepareTakeTextiles(built, [], []);
    assert.equal(prepared.success, true);
    assert.equal(readCalls, 1, "one shared opening probe across all textiles");

    const recorder = prepared.value.record();
    assert.equal(recorder.tracks.length, 2);
    assert.equal(recorder.tracks[0]!.part, "panel");
    assert.equal(recorder.tracks[1]!.part, "line");
    assert.equal(recorder.tracks[1]!.cordRadius, 0.01);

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

  test("refuses missing opening cloth surface, unsupported soft domains, and radius-less cords", () => {
    const built: ITextileSourceInput = {
      textiles: [
        makeLatticeProp("missing-surface", 3),
        makeLatticeProp("thin-cord", 1),
        { id: "raw-textile", soft: { type: "textile" } },
      ],
      performance: {
        interval: { start: 0, end: 1 },
        read: () => ({ success: true, value: { effects: [] }, warnings: [] }),
      },
    };

    const prepared = prepareTakeTextiles(built, [], []);
    assert.equal(prepared.success, false);
    assert.equal(prepared.errors.length, 3);
    assert.ok(prepared.errors.some((error) => error.domain === "constraint" && error.location?.subject === "missing-surface" && error.path === "effects"));
    assert.ok(prepared.errors.some((error) => error.domain === "constraint" && error.location?.subject === "thin-cord" && error.path === "soft.contact.thickness"));
    assert.ok(prepared.errors.some((error) => error.domain === "constraint" && error.location?.subject === "raw-textile" && error.path === "soft"));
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
