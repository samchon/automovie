import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMaterial,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { validateMaterialLobes } from "./validateMaterialLobes";

const paths = (material: object, parts: object[] = []): string[] => {
  const out = new AutoMovieGeometryViolationCollector();
  validateMaterialLobes({
    material: { id: "silk", ...material } as IAutoMovieMaterial,
    path: "$m",
    parts: parts as IAutoMovieModelPart[],
    partsPath: "$p",
    collector: out,
  });
  return out.items.map((item) => item.path);
};

const meshPart = (uvs: number[] | null): object => ({
  id: "cloth",
  material: "silk",
  geometry: { type: "mesh", mesh: { uvs } },
});

describe("validateMaterialLobes", (): void => {
  test("a material without optional lobes has nothing to admit", (): void => {
    assert.deepEqual(paths({}), []);
  });

  test("bounds anisotropy strength, sheen roughness and specular intensity to [0, 1]", (): void => {
    assert.deepEqual(
      paths({
        anisotropy: { strength: 1.5, rotation: 0 },
        sheen: { color: { r: 1, g: 1, b: 1, a: null, hex: null }, roughness: -0.5 },
        specularIntensity: 2,
      }),
      ["$m.anisotropy.strength", "$m.sheen.roughness", "$m.specularIntensity"],
    );
  });

  test("an anisotropic material needs UV0 on every mesh part citing it", (): void => {
    const anisotropy = { strength: 0.5, rotation: 0 };
    assert.deepEqual(paths({ anisotropy }, [meshPart([0, 0])]), []);
    assert.deepEqual(
      paths({ anisotropy }, [
        meshPart(null),
        { id: "rod", material: "silk", geometry: { type: "cylinder" } },
        { id: "other", material: "wool", geometry: { type: "box" } },
      ]),
      ["$p[0].geometry.mesh.uvs", "$p[1].geometry"],
    );
  });

  test("a part needs each further coordinate set its material reads", (): void => {
    const material = {
      baseColorTexture: "weave",
      occlusionTexture: { asset: "baked", texCoord: 2, colorSpace: "linear" },
    };
    const cloth = { type: "mesh", mesh: { uvs: [0, 0], moreUvs: [[0, 0]] } };
    assert.deepEqual(
      paths(material, [
        { material: "silk", geometry: cloth },
        { material: "silk", geometry: { type: "mesh", mesh: { uvs: null, moreUvs: [[0, 0], [1, 1]] } } },
        { material: "silk", geometry: { type: "primitive" } },
        { material: "wool", geometry: cloth },
      ]),
      ["$p[0].geometry.mesh.moreUvs[1]", "$p[2].geometry"],
    );
  });

  test("fibres need a direction, also without a stretched highlight, and a spread above zero", (): void => {
    const fibre = { absorption: { r: 0.1, g: 0.2, b: 0.4 }, spreadAlongDeg: 8, spreadAroundDeg: 12, tiltDeg: -2 };
    const anisotropy = { strength: 0, rotation: 0 };
    assert.deepEqual(paths({ fibre, anisotropy }, [meshPart([0, 0])]), []);
    assert.deepEqual(paths({ fibre, anisotropy }, [meshPart(null)]), ["$p[0].geometry.mesh.uvs"]);
    assert.deepEqual(paths({ fibre }), ["$m.anisotropy"]);
    assert.deepEqual(
      paths({ anisotropy, fibre: { ...fibre, absorption: { r: 0, g: -1, b: 0 }, spreadAlongDeg: 0, spreadAroundDeg: -1 } }),
      ["$m.fibre.absorption.g", "$m.fibre.spreadAlongDeg", "$m.fibre.spreadAroundDeg"],
    );
  });

  test("zero anisotropy draws no highlight, so it asks for no tangent frame", (): void => {
    assert.deepEqual(paths({ anisotropy: { strength: 0, rotation: 0 } }, [meshPart(null)]), []);
  });
});
