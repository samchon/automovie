import { nclose } from "@automovie/config";
import type {
  IAutoMovieHumanScalpHair,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { prepareHumanHairMount } from "./prepareHumanHairMount";

/** A decimetre half-width, with head pivot at the lower face. */
function box(): Parameters<typeof prepareHumanHairMount>[0] {
  const shape: THREE.BoxGeometry = new THREE.BoxGeometry(0.2, 0.2, 0.2);
  function bone(bone: IAutoMovieResolvedBone["bone"], y: number, z: number): IAutoMovieResolvedBone {
    return {
      bone, worldPosition: { x: 0, y, z },
      localRotation: { x: 0, y: 0, z: 0, w: 1 },
      worldRotation: { x: 0, y: 0, z: 0, w: 1 },
    };
  }
  const positions: number[] = Array.from(shape.getAttribute("position").array);
  return {
    revision: "box", owners: ["trunk"], coordinates: new Float64Array(positions.length),
    bodyMesh: { positions, indices: Array.from(shape.index!.array), skin: null, normals: null, uvs: null },
    restBones: [bone("head", -0.1, 0), bone("leftEye", 0, -0.03), bone("rightEye", 0, 0.03)],
  };
}

test("registered crop inherits head turn, retains buffers across dyes and releases each draw once", (): void => {
  let revision: string = "initial";
  const skin: ReturnType<typeof box> = { ...box(), get revision(): string { return revision; } };
  const root: THREE.Group = new THREE.Group();
  const head: THREE.Group = new THREE.Group();
  root.rotation.y = -Math.PI / 2;
  head.position.y = -0.1;
  root.add(head);
  root.updateMatrixWorld(true);
  const mount: ReturnType<typeof prepareHumanHairMount> = prepareHumanHairMount(skin, root, head);
  const crop: IAutoMovieHumanScalpHair = {
    length: 18, color: "brown", style: "crop", curl: "I", hairline: "round",
  };
  mount.apply(undefined, "cards");
  mount.apply({ ...crop, length: 0 }, "cards");
  assert.equal(head.children.length, 0);
  mount.apply(crop, "cards");
  const mesh: THREE.Object3D = head.children[0]!;
  assert.ok(mesh instanceof THREE.Mesh);
  const geometry: THREE.BufferGeometry = mesh.geometry;
  // The comparison keeps the lower-cost allocation. Subdivision is
  // measured separately against the exact same direct stroke budget.
  assert.equal(geometry.index!.count / 3, 3202);
  const brown: THREE.MeshPhysicalMaterial = mesh.material;
  const uv: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = geometry.getAttribute("uv");
  const snapshot: number[] = Array.from(uv.array);
  const first: THREE.Vector3 = new THREE.Vector3().fromBufferAttribute(geometry.getAttribute("position"), 0);
  const expected: THREE.Vector3 = new THREE.Vector3(first.x, first.y, first.z);
  // Registration cancels the translated pivot. A second quarter turn
  // composes to a half turn about Y. Only binary64 matrix roundoff enters.
  head.rotation.y = -Math.PI / 2;
  root.updateMatrixWorld(true);
  const world: THREE.Vector3 = mesh.localToWorld(first);
  assert.ok(nclose(world.x, -expected.x, 1e-15));
  assert.ok(nclose(world.y, expected.y, 1e-15));
  assert.ok(nclose(world.z, -expected.z, 1e-15));
  mount.apply({ ...crop, color: "red" }, "cards");
  assert.equal(mesh.geometry, geometry);
  assert.notEqual(mesh.material, brown);
  assert.ok(brown.map);
  assert.equal(mesh.material.map, brown.map);
  assert.equal(mesh.geometry.getAttribute("uv"), uv);
  assert.deepEqual(Array.from(uv.array), snapshot);
  let released: number = 0;
  function count(): void { ++released; }
  geometry.addEventListener("dispose", count);
  brown.map.addEventListener("dispose", count);
  brown.addEventListener("dispose", count);
  mesh.material.addEventListener("dispose", count);
  mount.apply(crop, "direct");
  assert.notEqual(mesh.geometry, geometry);
  assert.equal(mesh.material.map, null);
  mesh.geometry.addEventListener("dispose", count);
  mesh.material.addEventListener("dispose", count);
  mount.apply(undefined, "cards");
  assert.equal(head.children.length, 0);
  mount.apply(crop, "cards");
  assert.equal(head.children[0], mesh);
  assert.equal(mesh.geometry, geometry);
  assert.equal(mesh.material, brown);
  assert.throws((): void => mount.apply({ ...crop, length: 19 }, "cards"), /18 mm/);
  revision = "changed";
  assert.throws((): void => mount.apply(crop, "cards"), /Retired/);
  mount.dispose();
  mount.dispose();
  assert.equal(head.children.length, 0);
  assert.equal(released, 6);
});
