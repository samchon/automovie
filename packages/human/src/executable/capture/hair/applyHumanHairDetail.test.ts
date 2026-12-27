import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { applyHumanHairDetail } from "./applyHumanHairDetail";

test("changing cuts resets both strand and mesh width and charges each morph once", () => {
  function ribbons(): THREE.BufferGeometry {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute([
      0, 1 - 1e-8, 0, 0, 1 + 1e-8, 0, 0, 0, -0.001, 0, 0, 0.001,
    ], 3));
    geometry.setIndex([0, 1, 2, 1, 3, 2]);
    return geometry;
  }
  const crop = ribbons();
  const layered = ribbons();
  const next = ribbons();
  const mesh = new THREE.Mesh(crop, new THREE.MeshBasicMaterial());
  const strands = { width: 1 };
  try {
    assert.equal(applyHumanHairDetail(mesh, strands, 2, false, 5), 48);
    assert.equal(crop.drawRange.count, 3);
    assert.equal(Math.abs(crop.morphAttributes.position![0]!.array[1]!), 0);
    assert.equal(strands.width, 2);
    assert.equal(mesh.morphTargetInfluences![0], 1);
    for (const geometry of [layered, next]) {
      mesh.geometry = geometry;
      assert.equal(applyHumanHairDetail(mesh, strands, 2, geometry === layered, geometry === layered ? 5 : 1), 0);
      assert.equal(strands.width, 1);
      assert.equal(mesh.morphTargetInfluences, undefined);
      assert.equal(mesh.morphTargetDictionary, undefined);
      mesh.geometry = crop;
      assert.equal(applyHumanHairDetail(mesh, strands, 2, false, 3), 0);
      assert.equal(strands.width, 1.5);
      assert.equal(mesh.morphTargetInfluences![0], 0.5);
      assert.equal(applyHumanHairDetail(mesh, strands, 2, false, null), 0);
      assert.equal(crop.drawRange.count, 6);
      assert.equal(strands.width, 1);
      assert.equal(mesh.morphTargetInfluences![0], 0);
    }
  } finally {
    for (const geometry of [crop, layered, next]) geometry.dispose();
    mesh.material.dispose();
  }
});
