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
    assert.throws((): void => {
      const matrix: IAutoMovieRenderDrawScene = buildPreparedPoseMatrix(
        "tube", pose, prepared, (): void => undefined,
        { ...params, body: { ...params.body, ageYears: 17 } },
        { survey: [{ poses: ["neutral"], of: ["face"], from: ["front"] }] },
      );
      matrix.dispose();
    }, /wearer|girths/u);
  });
