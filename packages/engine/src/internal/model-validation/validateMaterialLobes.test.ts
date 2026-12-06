import type {
  IAutoMovieMaterial,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { validateMaterialLobes } from "./validateMaterialLobes";

const paths = (material: object, parts: object[] = []): string[] => {
  const out = new AutoMovieEngineViolationCollector();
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

  test("zero anisotropy draws no highlight, so it asks for no tangent frame", (): void => {
    assert.deepEqual(paths({ anisotropy: { strength: 0, rotation: 0 } }, [meshPart(null)]), []);
  });
});
