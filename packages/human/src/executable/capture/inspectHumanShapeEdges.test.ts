import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { inspectHumanShapeEdges } from "./inspectHumanShapeEdges";

test("a mouth piece reports a missing weight row even away from its longest side", (): void => {
  const result = inspectHumanShapeEdges.restored("lining", {
    positions: [0, 0, 0, 0, 3, 0, 4, 3, 0],
    indices: [0, 1, 2], normals: null, uvs: null,
    skin: {
      joints: ["jaw"], boneIndices: new Uint16Array(12),
      weights: [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0],
    },
  });
  assert.match(result, /restored lining sum\[0,1\] longest 5 m/u);
  assert.match(result, /lining\[2\]\(4,3,0\) jaw=1/u);
});

test("split edge inspection follows the active morph and the world transform", (): void => {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute([1, 3, 0, 1, 0, 0, 5, 0, 0], 3));
  geometry.setIndex([0, 1, 2]);
  geometry.morphTargetsRelative = true;
  geometry.morphAttributes.position = [new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, -8, 22, 0], 3)];
  const material = new THREE.MeshBasicMaterial();
  const mesh = new THREE.Mesh(geometry, material);
  try {
    mesh.position.set(-1, 0, 0);
    mesh.updateMatrixWorld(true);
    mesh.morphTargetInfluences![0] = 0.5;
    const result = inspectHumanShapeEdges.placed(mesh);
    assert.match(result, /longest 5 m, CPU posed 11 m/u);
    assert.match(result, /\[1\] \(1,0,0\) attributes\[rigid\] to world \(0,0,0\)/u);
    assert.match(result, /\[2\] \(5,0,0\) attributes\[rigid\] to world \(0,11,0\)/u);
  } finally {
    geometry.dispose();
    material.dispose();
  }
});
