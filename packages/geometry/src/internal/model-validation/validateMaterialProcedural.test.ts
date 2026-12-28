import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMaterial,
  IAutoMovieProceduralPattern,
} from "@automovie/interface";

import type { IValidateMaterialProceduralProps } from "./IValidateMaterialProceduralProps";

import { validateMaterialProcedural } from "./validateMaterialProcedural";

const surface = (over: object = {}): object => ({
  pattern: { type: "constant", value: 0.5 },
  seed: 1,
  scale: 0.5,
  colors: [{ r: 0.5, g: 0.5, b: 0.5, a: null, hex: null }],
  roughness: { atZero: 0.4, atOne: 0.9 },
  relief: 0.2,
  ...over,
});

const paths = (material: object): string[] => {
  const out = new AutoMovieGeometryViolationCollector();
  validateMaterialProcedural({
    material: { id: "m", ...material } as IAutoMovieMaterial,
    path: "$m",
    collector: out,
  } as unknown as IValidateMaterialProceduralProps);
  return out.items.map((item) => item.path);
};

describe("validateMaterialProcedural", (): void => {
  test("a material without a procedural surface, or with a valid one, is admitted", (): void => {
    assert.deepEqual(paths({}), []);
    assert.deepEqual(paths({ procedural: surface() }), []);
    const across: IAutoMovieProceduralPattern = { type: "coordinate", direction: { x: 0, y: 1, z: 0 } };
    assert.deepEqual(paths({ procedural: surface({ pattern: { type: "ramp", of: across, keys: [{ at: 0, value: 0 }, { at: 1, value: 1 }] } }) }), []);
  });

  test("a procedural surface excludes base-colour and roughness textures", (): void => {
    assert.deepEqual(paths({ procedural: surface(), baseColorTexture: "albedo" }), ["$m.procedural"]);
    assert.deepEqual(paths({ procedural: surface(), metallicRoughnessTexture: "orm" }), ["$m.procedural"]);
  });

  test("seed, scale, roughness and relief are bounded", (): void => {
    assert.deepEqual(
      paths({
        procedural: surface({ seed: -1, scale: 0, roughness: { atZero: -0.1, atOne: 1.1 }, relief: -1 }),
      }),
      [
        "$m.procedural.seed",
        "$m.procedural.scale",
        "$m.procedural.roughness.atZero",
        "$m.procedural.roughness.atOne",
        "$m.procedural.relief",
      ],
    );
  });

  test("a pattern names each node it cannot compute", (): void => {
    const still: IAutoMovieProceduralPattern = { type: "coordinate", direction: { x: 0, y: 0, z: 0 } };
    const one: IAutoMovieProceduralPattern = { type: "constant", value: 1 };
    const pattern: IAutoMovieProceduralPattern = {
      type: "sum",
      of: [
        { type: "sine", of: still },
        { type: "maximum", of: [] },
        { type: "noise", layer: -1, octaves: 0, lacunarity: 0, gain: -1, at: { x: one, y: still, z: one } },
        { type: "ramp", of: one, keys: [{ at: 1, value: 0 }, { at: 1, value: 1 }] },
        { type: "ramp", of: one, keys: [] },
      ],
    };
    assert.deepEqual(paths({ procedural: surface({ pattern }) }), [
      "$m.procedural.pattern.of[0].of.direction",
      "$m.procedural.pattern.of[1].of",
      "$m.procedural.pattern.of[2].layer",
      "$m.procedural.pattern.of[2].octaves",
      "$m.procedural.pattern.of[2].lacunarity",
      "$m.procedural.pattern.of[2].gain",
      "$m.procedural.pattern.of[2].at.y.direction",
      "$m.procedural.pattern.of[3].keys[1].at",
      "$m.procedural.pattern.of[4].keys",
    ]);
  });

  test("validates a shared clean procedural DAG in linear visits while preserving all paths to invalid shared nodes", (): void => {
    let leafReads: number = 0;
    const leaf: IAutoMovieProceduralPattern = {
      get type(): "constant" {
        ++leafReads;
        return "constant";
      },
      value: 1,
    };
    let node: IAutoMovieProceduralPattern = leaf;
    for (let d: number = 0; d < 6; ++d) node = { type: "sum", of: [node, node] };
    assert.deepEqual(paths({ procedural: surface({ pattern: node }) }), []);
    // Without memoization of clean nodes, depth 6 visits the leaf 2^6 = 64 times.
    assert.ok(leafReads <= 2, `shared clean leaf validated ${leafReads} times`);

    // Positive control: an invalid shared node must still report every path in order.
    const bad: IAutoMovieProceduralPattern = { type: "coordinate", direction: { x: 0, y: 0, z: 0 } };
    assert.deepEqual(paths({ procedural: surface({ pattern: { type: "sum", of: [bad, bad] } }) }), [
      "$m.procedural.pattern.of[0].direction",
      "$m.procedural.pattern.of[1].direction",
    ]);
  });
});
