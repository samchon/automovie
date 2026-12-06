import type {
  IAutoMovieMaterial,
  IAutoMovieValidateMaterialProcedural,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { validateMaterialProcedural } from "./validateMaterialProcedural";

const surface = (over: object = {}): object => ({
  kind: "stone",
  seed: 1,
  scale: 0.5,
  colors: [{ r: 0.5, g: 0.5, b: 0.5, a: null, hex: null }],
  roughness: { atZero: 0.4, atOne: 0.9 },
  relief: 0.2,
  ...over,
});

const paths = (material: object): string[] => {
  const out = new AutoMovieEngineViolationCollector();
  validateMaterialProcedural({
    material: { id: "m", ...material } as IAutoMovieMaterial,
    path: "$m",
    collector: out,
  } as unknown as IAutoMovieValidateMaterialProcedural.IProps);
  return out.items.map((item) => item.path);
};

describe("validateMaterialProcedural", (): void => {
  test("a material without a procedural surface, or with a valid one, is admitted", (): void => {
    assert.deepEqual(paths({}), []);
    assert.deepEqual(paths({ procedural: surface() }), []);
    assert.deepEqual(paths({ procedural: surface({ kind: "wood", axis: { x: 0, y: 1, z: 0 } }) }), []);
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

  test("only wood, fabric and brushed metal take an axis, and they need one", (): void => {
    assert.deepEqual(paths({ procedural: surface({ kind: "fabric" }) }), ["$m.procedural.axis"]);
    assert.deepEqual(paths({ procedural: surface({ axis: { x: 1, y: 0, z: 0 } }) }), ["$m.procedural.axis"]);
    assert.deepEqual(paths({ procedural: surface({ kind: "brushedMetal", axis: { x: 0, y: 0, z: 0 } }) }), [
      "$m.procedural.axis",
    ]);
  });
});
