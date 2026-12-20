import type {
  IAutoMoviePerformanceReader,
  IAutoMovieSoftBodySurface,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { PlaygroundPerformance } from "../../playground/package/PlaygroundPerformance";
import { prepareTakeTextiles } from "./prepareTakeTextiles";

function makeSurface(step: number, y: number): IAutoMovieSoftBodySurface {
  return {
    step,
    mesh: {
      positions: [0, y, 0, 1, y, 0, 0, y, 1],
      normals: [0, 1, 0, 0, 1, 0, 0, 1, 0],
      indices: [0, 1, 2],
      uvs: [0, 0, 1, 0, 0, 1],
    },
  } as unknown as IAutoMovieSoftBodySurface;
}

function makeLatticeProp(id: string, columns: number, thickness?: number) {
  return {
    id,
    soft: {
      type: "lattice" as const,
      lattice: { rows: 2, columns },
      ...(thickness === undefined ? {} : { contact: { thickness } }),
      solver: { fixedStepDuration: 1 / 120, maxSteps: 120 },
      anchors: [],
      colliders: [],
    },
  };
}

/**
 * Deterministic unit coverage of `prepareTakeTextiles`:
 *
 * 1. Consumes compiler-provided `cloth` surfaces directly from `sample.effects`
 *    with a single opening probe read across multiple textiles and zero extra
 *    `read` or `soft` calls during frame recording.
 * 2. Refuses missing compiled cloth surfaces, unsupported soft declarations,
 *    and 1-column cords without physical contact thickness.
 * 3. Throws when a frame sample omits the compiled cloth surface instead of
 *    projecting particles locally.
 */
describe("prepareTakeTextiles", () => {
  test("consumes compiler cloth effects directly with one opening probe and zero per-frame soft reads", () => {
    let readCalls = 0;
    let softCalls = 0;
    const openingEffects: IAutoMoviePerformanceReader.IEffect[] = [
      { type: "cloth", subject: "flag", surface: makeSurface(0, 1) },
      { type: "cloth", subject: "rope", surface: makeSurface(0, 2) },
    ];
    const built = {
      textiles: [
        makeLatticeProp("flag", 4, 0.002),
        makeLatticeProp("rope", 1, 0.01),
      ],
      performance: {
        interval: { start: 0, end: 1 },
        read: () => {
          ++readCalls;
          return { success: true as const, value: { effects: openingEffects }, warnings: [] };
        },
        soft: () => {
          ++softCalls;
          throw new Error("soft() must not be called when consuming compiled cloth effects");
        },
      },
    } as unknown as PlaygroundPerformance.IBuilt;

    const prepared = prepareTakeTextiles(built, [], []);
    assert.equal(prepared.success, true);
    assert.equal(readCalls, 1, "one shared opening probe across all textiles");
    assert.equal(softCalls, 0, "no local particle projection calls");

    const recorder = prepared.value.record();
    assert.equal(recorder.tracks.length, 2);
    assert.equal(recorder.tracks[0]!.part, "panel");
    assert.equal(recorder.tracks[1]!.part, "line");
    assert.equal(recorder.tracks[1]!.cordRadius, 0.01);

    recorder.sample(0, openingEffects);
    recorder.sample(0.5, [
      { type: "cloth", subject: "flag", surface: makeSurface(60, 1.25) },
      { type: "cloth", subject: "rope", surface: makeSurface(60, 2.5) },
    ]);

    assert.equal(readCalls, 1, "passing sample.effects avoids redundant reader reads");
    assert.equal(softCalls, 0);
    assert.deepEqual(recorder.tracks[0]!.topology.indices, [0, 1, 2]);
    assert.equal(recorder.tracks[0]!.frames.length, 2);
    assert.equal(recorder.tracks[0]!.frames[1]!.mesh.positions[1], 1.25);
    assert.equal(recorder.tracks[1]!.frames[1]!.mesh.positions[1], 2.5);
  });

  test("refuses missing opening cloth surface, unsupported soft domains, and radius-less cords", () => {
    const built = {
      textiles: [
        makeLatticeProp("missing-surface", 3),
        makeLatticeProp("thin-cord", 1),
        { id: "raw-textile", soft: { type: "textile" } },
      ],
      performance: {
        interval: { start: 0, end: 1 },
        read: () => ({ success: true as const, value: { effects: [] }, warnings: [] }),
        soft: () => ({ success: true as const, value: [] }),
      },
    } as unknown as PlaygroundPerformance.IBuilt;

    const prepared = prepareTakeTextiles(built, [], []);
    assert.equal(prepared.success, false);
    assert.equal(prepared.errors.length, 3);
    assert.ok(prepared.errors.some((error) => error.path === "missing-surface" && error.axis === "effects"));
    assert.ok(prepared.errors.some((error) => error.path === "thin-cord" && error.axis === "soft.contact.thickness"));
    assert.ok(prepared.errors.some((error) => error.path === "raw-textile" && error.axis === "soft"));
  });

  test("reports missing cloth data during sampling instead of synthesizing a surface", () => {
    const openingEffects: IAutoMoviePerformanceReader.IEffect[] = [
      { type: "cloth", subject: "flag", surface: makeSurface(0, 1) },
    ];
    const built = {
      textiles: [makeLatticeProp("flag", 4)],
      performance: {
        interval: { start: 0, end: 1 },
        read: () => ({ success: true as const, value: { effects: openingEffects }, warnings: [] }),
        soft: () => {
          throw new Error("soft() must not be used to synthesize missing cloth surfaces");
        },
      },
    } as unknown as PlaygroundPerformance.IBuilt;

    const prepared = prepareTakeTextiles(built, [], []);
    assert.equal(prepared.success, true);
    const recorder = prepared.value.record();
    assert.throws(
      () => recorder.sample(0.25, []),
      /Missing compiled cloth surface for flag at 0\.25 s\./u,
    );
  });
});
