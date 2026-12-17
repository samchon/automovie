import { nclose } from "@automovie/config";
import type { IAutoMovieMesh, IAutoMovieModel } from "@automovie/interface";
import {
  AutoMovieRenderPreparedModel,
  type IAutoMovieRenderModelInstance,
  type IAutoMovieRenderPreparedModel,
} from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { IHumanSkinPaint } from "../../../internal/skin-appearance/IHumanSkinPaint";
import type { IHumanBrowPainter } from "../hair-material/IHumanBrowPainter";
import { prepareHumanBrowPaint } from "../hair-material/prepareHumanBrowPaint";
import type { IHumanSkinPainter } from "./IHumanSkinPainter";
import { prepareHumanSkinPaint } from "./prepareHumanSkinPaint";

function attribute(mesh: THREE.Object3D | undefined): THREE.BufferAttribute {
  assert.ok(mesh instanceof THREE.Mesh);
  const color: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = mesh.geometry.getAttribute("color");
  assert.ok(color instanceof THREE.BufferAttribute);
  return color;
}

function rgb(color: THREE.BufferAttribute, index: number): number[] {
  return [color.getX(index), color.getY(index), color.getZ(index)];
}

function near(actual: readonly number[], expected: readonly number[]): boolean {
  // One binary32 rounding of a factor below two.
  return expected.every((value: number, k: number): boolean => nclose(actual[k]!, value, 2.4e-7));
}

test("skin and iris paint reach every drawn copy, compose under brows and restore the template", (): void => {
  const prepared: number[] = [1, 1, 1, 1, 1, 1, 0.75, 1, 1, 1, 1, 1];
  const bodyMesh: IAutoMovieMesh = {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0],
    indices: [0, 1, 2, 1, 3, 2], normals: null, uvs: null, colors: prepared.slice(),
    targets: [{ name: "lift", indices: [3], positions: [0, 0, 0.25], normals: null }],
    skin: {
      joints: ["hips"], method: "dual-quaternion",
      boneIndices: new Array<number>(16).fill(0),
      weights: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    },
  };
  const globe: IAutoMovieMesh = {
    positions: [0.012, 0, 0, 0, 0.012, 0, 0, 0, 0.012], indices: [0, 1, 2],
    normals: null, uvs: null, colors: [0.2, 0.1, 0.05, 1, 1, 1, 1, 1, 1], skin: null,
  };
  const model: IAutoMovieModel = {
    id: "paint", name: null, origin: "generated", asset: null, body: null,
    materials: [
      {
        id: "human.skin", name: null, baseColor: { r: 0.85, g: 0.72, b: 0.64, a: 1, hex: null },
        opacity: 1, metallic: 0, roughness: 0.75, emissive: null, baseColorTexture: null,
      },
      {
        id: "human.eye", name: null, baseColor: { r: 0.94, g: 0.94, b: 0.95, a: 1, hex: null },
        opacity: 1, metallic: 0, roughness: 0.15, emissive: null, baseColorTexture: null,
      },
    ],
    parts: [
      {
        id: "body", name: null, material: "human.skin", attachedBone: null, transform: null,
        geometry: { type: "mesh", mesh: bodyMesh },
      },
      {
        id: "eye.globe", name: null, material: "human.eye", attachedBone: "hips", transform: null,
        geometry: { type: "mesh", mesh: globe },
      },
    ],
    skeleton: { id: "rig", bones: [{
      bone: "hips", parent: null, constraint: null, rest: {
        translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
    }] },
  };
  const template: IAutoMovieRenderPreparedModel = AutoMovieRenderPreparedModel.prepare(model);
  const instance: IAutoMovieRenderModelInstance = template.instantiate();
  const skin: IHumanSkinPainter = prepareHumanSkinPaint(instance, {
    bodyMesh, eyeMeshes: [{ bone: "rightEye", name: "eye.globe", mesh: globe }],
  });
  let brow: IHumanBrowPainter | undefined;
  try {
    const fixed: THREE.Object3D | undefined = instance.model.parts.get("body");
    assert.ok(fixed instanceof THREE.Mesh && fixed.material instanceof THREE.MeshPhysicalMaterial);
    const material: THREE.MeshPhysicalMaterial = fixed.material;
    const moving: THREE.Object3D | undefined = fixed.children[0];
    const a: THREE.BufferAttribute = attribute(fixed);
    const b: THREE.BufferAttribute = attribute(moving);
    const e: THREE.BufferAttribute = attribute(instance.model.parts.get("eye.globe"));
    const originals: THREE.TypedArray[] = [a.array, b.array, e.array];
    const snapshot: number[][] = originals.map((array: THREE.TypedArray): number[] => Array.from(array));
    const map: Int32Array = (moving as THREE.Mesh).geometry.userData.automovieSourceVertices;
    const edge: number = map.indexOf(1);
    const tip: number = map.indexOf(3);
    assert.ok(edge >= 0 && tip >= 0);
    skin.apply(undefined);
    assert.equal(a.array, originals[0]);
    const paint: IHumanSkinPaint = {
      bodyMesh, base: [0.5, 0.3, 0.2], roughness: 0.6, specularIntensity: 0.3, ior: 1.4,
      vertices: Uint32Array.of(1, 2), factors: Float32Array.of(1.2, 1.1, 1, 1.5, 0.8, 0.9),
      eyes: [{ name: "eye.globe", factors: Float32Array.of(0.1, 0.2, 0.3, 1, 1, 1, 1, 1, 1) }],
      clipped: 0,
    };
    skin.apply(paint);
    assert.deepEqual([material.color.r, material.color.g, material.color.b], [0.5, 0.3, 0.2]);
    assert.deepEqual([material.roughness, material.specularIntensity], [0.6, 0.3]);
    assert.ok(nclose(material.ior, 1.4, 1e-12));
    assert.ok(near(rgb(a, 1), [1.2, 1.1, 1]) && near(rgb(b, edge), [1.2, 1.1, 1]));
    assert.ok(near(rgb(a, 2), [1.5, 0.8, 0.9]));
    assert.deepEqual(rgb(a, 0), [1, 1, 1]);
    assert.deepEqual(rgb(b, tip), [1, 1, 1]);
    assert.ok(near(rgb(e, 0), [0.1, 0.2, 0.3]));
    // The template's arrays and the prepared record stay unwritten.
    originals.forEach((array: THREE.TypedArray, i: number): void => assert.deepEqual(Array.from(array), snapshot[i]));
    assert.deepEqual(bodyMesh.colors, prepared);
    // A different vertex list resets the former slots.
    const moved: IHumanSkinPaint = { ...paint, vertices: Uint32Array.of(3), factors: Float32Array.of(0.5, 0.5, 0.5) };
    skin.apply(moved);
    assert.deepEqual(rgb(a, 1), [1, 1, 1]);
    assert.deepEqual(rgb(a, 2), [0.75, 1, 1]);
    // Only the moving region draws vertex 3.
    assert.ok(near(rgb(b, tip), [0.5, 0.5, 0.5]));
    skin.apply(paint);
    // A later brow layer reads the painted skin and its base as its original.
    const painted: THREE.TypedArray = a.array;
    brow = prepareHumanBrowPaint(instance, { bodyMesh });
    brow.apply([{
      bodyMesh, side: "left", color: "black", vertices: Uint32Array.of(1), coverage: Float32Array.of(0.5),
    }]);
    const black: THREE.Color = new THREE.Color(0x2a2a2a);
    assert.ok(nclose(a.getX(1) * 0.5, 0.5 * (0.5 * 1.2) + 0.5 * black.r, 1e-6));
    skin.apply({ ...paint, roughness: 0.4 });
    assert.equal(material.roughness, 0.4);
    const recoloured: IHumanSkinPaint = { ...paint, factors: Float32Array.of(1.3, 1.1, 1, 1.5, 0.8, 0.9) };
    assert.throws((): void => skin.apply(recoloured), /Another paint layer/u);
    assert.throws((): void => skin.apply(undefined), /Another paint layer/u);
    brow.dispose();
    brow = undefined;
    assert.equal(a.array, painted);
    skin.apply(recoloured);
    assert.ok(near(rgb(a, 1), [1.3, 1.1, 1]) && near(rgb(b, edge), [1.3, 1.1, 1]));
    assert.throws((): void => skin.apply({ ...paint, bodyMesh: { ...bodyMesh } }), /different skin/u);
    assert.throws((): void => skin.apply({ ...paint, factors: Float32Array.of(Number.NaN, 1, 1, 1, 1, 1) }), /non-finite/u);
    assert.throws((): void => skin.apply({ ...paint, eyes: [{ name: "eye.other", factors: new Float32Array(9) }] }), /globe/u);
    skin.dispose();
    [a.array, b.array, e.array].forEach((array: THREE.TypedArray, i: number): void => assert.equal(array, originals[i]));
    assert.deepEqual([material.color.r, material.color.g, material.color.b], [0.85, 0.72, 0.64]);
    assert.deepEqual([material.roughness, material.specularIntensity], [0.75, 1]);
    assert.ok(nclose(material.ior, 1.5, 1e-12));
    assert.throws((): void => skin.apply(paint), /no longer active/u);
  } finally {
    brow?.dispose();
    skin.dispose();
    instance.dispose();
    template.dispose();
  }
});
