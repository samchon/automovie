import type { IAutoMovieHumanParameters, IAutoMovieHumanPreparedSkin } from "@automovie/interface";
import type { IAutoMovieRenderDrawScene } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { prepareHumanMasterSkin } from "../../../internal/test/skin-rig/prepareHumanMasterSkin";
import { useHumanTestSharedStore } from "../../../internal/test/skin-rig/useHumanTestSharedStore";
import { buildPreparedPoseMatrix } from "../../buildPreparedPoseMatrix";
import { bareHumanParameters } from "../bareHumanParameters";
import { HUMAN_CAST } from "../people/HUMAN_CAST";

useHumanTestSharedStore();

// Inspect the measured placement and the two drawn layers without starting a renderer.
for (const name of ["eli", "mai", "alex", "ada"])
  test(`the standing survey of ${name} requires both fitted layers before showing the figure`, async (): Promise<void> => {
    const params: IAutoMovieHumanParameters = bareHumanParameters(HUMAN_CAST[name]!.parameters);
    const prepared: IAutoMovieHumanPreparedSkin = prepareHumanMasterSkin({ params });
    const matrix: IAutoMovieRenderDrawScene = buildPreparedPoseMatrix(
      name, "mannequin", prepared, (): void => undefined, params,
    );
    try {
      const root: THREE.Object3D | undefined = matrix.scene.getObjectByName(name);
      assert.ok(root && !root.visible);
      await matrix.seek(0);
      assert.ok(root.visible);
      for (const layer of ["hoodie.trousers", "hoodie.hoodie"]) {
        const mesh: THREE.Object3D | undefined = root.getObjectByName(layer);
        assert.ok(mesh instanceof THREE.Mesh && mesh.visible, layer);
        assert.ok(mesh.material instanceof THREE.Material && mesh.material.visible);
        assert.equal(mesh.material.opacity, 1);
        assert.equal(mesh.material.transparent, false);
      }
    } finally {
      matrix.dispose();
    }
  });
