import type { IAutoMovieHumanParameters, IAutoMovieHumanPreparedSkin } from "@automovie/interface";
import { AutoMovieRenderInspectionPalette, type IAutoMovieRenderDrawScene } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../internal/test/people/HUMAN_TEST_PEOPLE";
import { bindHumanTube } from "../internal/test/skin-rig/bindHumanTube";
import { buildPreparedPoseMatrix } from "./buildPreparedPoseMatrix";

test("a person without a finish has the grey of clay on every surface, whatever pass draws it", async (): Promise<void> => {
  const prepared: IAutoMovieHumanPreparedSkin = bindHumanTube(false).skin;
  const { params }: { readonly params: IAutoMovieHumanParameters } = HUMAN_TEST_PEOPLE.averageWoman;
  assert.ok(params.appearance === undefined && params.pigmentation === undefined);
  const { scene, seek, dispose }: IAutoMovieRenderDrawScene =
    buildPreparedPoseMatrix("tube", "mannequin", prepared, (): void => undefined, params);
  try {
    await seek(0);
    const colors: Set<number> = new Set();
    scene.traverse((object: THREE.Object3D): void => {
      if (!(object instanceof THREE.Mesh)) return;
      for (const material of [object.material].flat() as THREE.MeshStandardMaterial[]) {
        colors.add(material.color.getHex());
        assert.equal(material.map, null, object.name);
        assert.equal(material.vertexColors, false, object.name);
        assert.equal(material.emissive.getHex(), 0, object.name);
      }
    });
    assert.deepEqual([...colors], [AutoMovieRenderInspectionPalette.clay]);
  } finally {
    dispose();
  }
});

for (const pose of ["head", "mannequin", "survey"] as const)
  test(`a younger person's ${pose} requires the full sports outfit even on a head camera`, (): void => {
    // A tube cannot provide the cut. No scene may escape to the draw host.
    const { params } = HUMAN_TEST_PEOPLE.averageWoman;
    const prepared: IAutoMovieHumanPreparedSkin = bindHumanTube(false).skin;
    const stages: string[] = [];
    assert.throws((): void => {
      const matrix: IAutoMovieRenderDrawScene = buildPreparedPoseMatrix(
        "tube", pose, prepared, (stage): void => { stages.push(stage); },
        { ...params, body: { ...params.body, ageYears: 17 } },
        { survey: [{ poses: ["neutral"], of: ["face"], from: ["front"] }] },
      );
      matrix.dispose();
    }, /wearer|girths/u);
    assert.deepEqual(stages.slice(stages.indexOf("matrix")), ["matrix", "measure for hoodie"]);
  });

for (const count of [17, 34])
  test(`Require verified outfit coverage on every capture matrix route for ${count} failed cuts`, (): void => {
    const routes = [
      "head", "mannequin", "survey", "underwear", "report-dressed", "dressed", "sports", "style-outfit", "outfit",
      "outfit-hoodie", "outfit-coat", "outfit-cartoon", "hair-matrix", "lash-matrix", "viseme-matrix",
      "contact-matrix", "contact-matrix-before",
    ] as const;
    const { params } = HUMAN_TEST_PEOPLE.averageWoman;
    const escaped: string[] = [];
    const bypassed: string[] = [];
    let refused: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const pose = routes[i % routes.length]!;
      const prepared: IAutoMovieHumanPreparedSkin = bindHumanTube(false).skin;
      let matrix: IAutoMovieRenderDrawScene;
      try {
        matrix = buildPreparedPoseMatrix(
          "tube", pose, prepared, (): void => undefined,
          { ...params, body: { ...params.body, ageYears: 17 } },
          { survey: [{ poses: ["neutral"], of: ["face"], from: ["front"] }] },
        );
      } catch (error) {
        if (error instanceof Error && /wearer|girths/u.test(error.message)) ++refused;
        else bypassed.push(pose);
        continue;
      }
      // No seek or draw. A returned scene is already a failure.
      escaped.push(pose);
      matrix.dispose();
    }
    assert.deepEqual({ escaped, bypassed, refused }, { escaped: [], bypassed: [], refused: count });
  });

for (const count of [16, 32])
  test(`Require verified outfit coverage before mounting ${count} head diagnostics`, (): void => {
    const { params } = HUMAN_TEST_PEOPLE.averageWoman;
    const diagnostics = ["hair-matrix", "lash-matrix", "viseme-matrix"] as const;
    let refusals: number = 0;
    for (let i: number = 0; i < count; ++i) {
      const prepared: IAutoMovieHumanPreparedSkin = bindHumanTube(false).skin;
      let returned: IAutoMovieRenderDrawScene;
      try {
        returned = buildPreparedPoseMatrix(
          "tube", diagnostics[i % diagnostics.length]!, prepared, (): void => undefined,
          { ...params, body: { ...params.body, ageYears: 17 } },
        );
      } catch (error) {
        assert.match(String(error), /wearer|girths/u);
        ++refusals;
        continue;
      }
      returned.dispose();
    }
    assert.equal(refusals, count);
  });
