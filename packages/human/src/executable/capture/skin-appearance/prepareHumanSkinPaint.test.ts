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
import { createHumanClinicalRig } from "../../../internal/test/skin-rig/createHumanClinicalRig";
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

function paintFixture() {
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
    rig: createHumanClinicalRig({}),
  };
  const template: IAutoMovieRenderPreparedModel = AutoMovieRenderPreparedModel.prepare(model);
  const instance: IAutoMovieRenderModelInstance = template.instantiate();
  return { template, instance, prepared, bodyMesh, globe };
}

test("skin and iris paint reach every drawn copy, refuse edits beneath another layer and restore the template", (): void => {
  const { template, instance, prepared, bodyMesh, globe } = paintFixture();
  const skin: IHumanSkinPainter = prepareHumanSkinPaint(instance, {
    bodyMesh, eyeMeshes: [{ bone: "rightEye", name: "eye.globe", mesh: globe }],
  });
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
      missing: [],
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
    for (const value of [-0.01, 1.01]) {
      assert.throws(() => skin.apply({ ...paint, roughness: value }), /roughness/u);
      assert.throws(() => skin.apply({ ...paint, specularIntensity: value }), /reflection/u);
    }
    assert.deepEqual([material.roughness, material.specularIntensity], [0.6, 0.3]);
    skin.apply({ ...paint, roughness: 0, specularIntensity: 1 });
    assert.deepEqual([material.roughness, material.specularIntensity], [0, 1]);
    // A different vertex list resets the former slots.
    const moved: IHumanSkinPaint = { ...paint, vertices: Uint32Array.of(3), factors: Float32Array.of(0.5, 0.5, 0.5) };
    skin.apply(moved);
    assert.deepEqual(rgb(a, 1), [1, 1, 1]);
    assert.deepEqual(rgb(a, 2), [0.75, 1, 1]);
    // Only the moving region draws vertex 3.
    assert.ok(near(rgb(b, tip), [0.5, 0.5, 0.5]));
    skin.apply(paint);
    // A later layer shows its own copy of the painted colours.
    const painted: THREE.TypedArray = a.array;
    a.array = painted.slice();
    skin.apply({ ...paint, roughness: 0.4 });
    assert.equal(material.roughness, 0.4);
    const recoloured: IHumanSkinPaint = { ...paint, factors: Float32Array.of(1.3, 1.1, 1, 1.5, 0.8, 0.9) };
    assert.throws((): void => skin.apply(recoloured), /Another paint layer/u);
    assert.throws((): void => skin.apply(undefined), /Another paint layer/u);
    a.array = painted;
    skin.apply(recoloured);
    assert.ok(near(rgb(a, 1), [1.3, 1.1, 1]) && near(rgb(b, edge), [1.3, 1.1, 1]));
    assert.throws((): void => skin.apply({ ...paint, bodyMesh: { ...bodyMesh } }), /different skin/u);
    assert.throws((): void => skin.apply({ ...paint, factors: Float32Array.of(-1, 1, 1, 1, 1, 1) }), /invalid skin factors/u);
    assert.throws((): void => skin.apply({ ...paint, factors: Float32Array.of(Number.MAX_VALUE, 1, 1, 1, 1, 1) }), /invalid skin factors/u);
    assert.throws((): void => skin.apply({ ...paint, eyes: [{ name: "eye.other", factors: new Float32Array(9) }] }), /globe/u);
    skin.dispose();
    [a.array, b.array, e.array].forEach((array: THREE.TypedArray, i: number): void => assert.equal(array, originals[i]));
    assert.deepEqual([material.color.r, material.color.g, material.color.b], [0.85, 0.72, 0.64]);
    assert.deepEqual([material.roughness, material.specularIntensity], [0.75, 1]);
    assert.ok(nclose(material.ior, 1.5, 1e-12));
    assert.throws((): void => skin.apply(paint), /no longer active/u);
  } finally {
    skin.dispose();
    instance.dispose();
    template.dispose();
  }
});

for (const count of [16, 32])
  for (const iris of [false, true])
    test(`Preserve newer skin paint when a lower layer is released first on ${count} pieces (${iris ? "eye" : "body"})`, (): void => {
      const { template, instance, bodyMesh, globe } = paintFixture();
      const root = instance.model.parts.get("body");
      assert.ok(root instanceof THREE.Mesh && root.material instanceof THREE.MeshPhysicalMaterial);
      const material: THREE.MeshPhysicalMaterial = root.material;
      const copies: THREE.Mesh[] = [];
      const source = root.children[0];
      assert.ok(source instanceof THREE.Mesh);
      const layers = (): IHumanSkinPainter => prepareHumanSkinPaint(instance, {
        bodyMesh, eyeMeshes: [{ bone: "rightEye", name: "eye.globe", mesh: globe }],
      });
      const lower = layers();
      const upper = layers();
      try {
        for (let i: number = 2; i < count; ++i) {
          const copy = new THREE.Mesh(source.geometry.clone(), material);
          copy.geometry.userData.automovieSourceVertices = source.geometry.userData.automovieSourceVertices;
          copy.userData.automovieMorphRegion = true;
          root.add(copy);
          copies.push(copy);
        }
        const pieces = [root, source, ...copies, instance.model.parts.get("eye.globe")].map(attribute);
        const original = pieces.map((piece) => piece.array);
        const paint: IHumanSkinPaint = {
          bodyMesh, base: null, roughness: 0.2, specularIntensity: null, ior: null,
          vertices: Uint32Array.of(1), factors: Float32Array.of(0.2, 0.4, 0.6),
          eyes: [], clipped: 0, missing: [],
        };
        lower.apply(paint);
        const held = pieces.map((piece) => piece.array);
        upper.apply(iris ? {
          ...paint, roughness: 0.8,
          vertices: new Uint32Array(), factors: new Float32Array(),
          eyes: [{ name: "eye.globe", factors: new Float32Array(9).fill(0.5) }],
        } : { ...paint, roughness: 0.8, factors: Float32Array.of(0.9, 0.5, 0.1) });
        const shown = pieces.map((piece) => piece.array);
        const versions = pieces.map((piece) => piece.version);
        assert.throws(() => lower.dispose(), /reverse order/u);
        assert.equal(pieces.reduce((sum, piece, i) => sum + piece.version - versions[i]!, 0), 0);
        pieces.forEach((piece, i) => assert.equal(piece.array, shown[i]));
        assert.equal(material.roughness, 0.8);
        upper.dispose();
        pieces.forEach((piece, i) => assert.equal(piece.array, held[i]));
        assert.equal(material.roughness, 0.2);
        lower.dispose();
        pieces.forEach((piece, i) => assert.equal(piece.array, original[i]));
        assert.equal(material.roughness, 0.75);
      } finally {
        upper.dispose();
        lower.dispose();
        for (const copy of copies) {
          root.remove(copy);
          copy.geometry.dispose();
        }
        instance.dispose();
        template.dispose();
      }
    });
