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

import type { IHumanBrowPaint } from "../../../internal/brow-appearance/IHumanBrowPaint";
import type { IHumanBrowPainter } from "./IHumanBrowPainter";
import { prepareHumanBrowPaint } from "./prepareHumanBrowPaint";

test("a one-sided tint reaches both copies of a moving skin edge without changing its pose", (): void => {
  const bodyMesh: IAutoMovieMesh = {
    positions: [0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 1, 0],
    indices: [0, 1, 2, 1, 3, 2], normals: null, uvs: null,
    colors: [1, 1, 1, 1, 1, 1, 0.75, 1, 1, 1, 1, 1],
    targets: [{ name: "lift", indices: [3], positions: [0, 0, 0.25], normals: null }],
    skin: {
      joints: ["hips"], method: "dual-quaternion",
      boneIndices: new Array<number>(16).fill(0),
      weights: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0],
    },
  };
  const model: IAutoMovieModel = {
    id: "paint", name: null, origin: "generated", asset: null, body: null,
    materials: [{
      id: "skin", name: null, baseColor: { r: 0.5, g: 0.25, b: 0.125, a: 1, hex: null },
      opacity: 1, metallic: 0, roughness: 1, emissive: null, baseColorTexture: null,
    }],
    parts: [{
      id: "body", name: null, material: "skin", attachedBone: null, transform: null,
      geometry: { type: "mesh", mesh: bodyMesh },
    }],
    skeleton: { id: "rig", bones: [{
      bone: "hips", parent: null, constraint: null, rest: {
        translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 },
        scale: { x: 1, y: 1, z: 1 },
      },
    }] },
  };
  const template: IAutoMovieRenderPreparedModel = AutoMovieRenderPreparedModel.prepare(model);
  const instance: IAutoMovieRenderModelInstance = template.instantiate();
  const painter: IHumanBrowPainter = prepareHumanBrowPaint(instance, { bodyMesh });
  try {
    const fixed: THREE.Object3D | undefined = instance.model.parts.get("body");
    assert.ok(fixed instanceof THREE.SkinnedMesh);
    const moving: THREE.Object3D | undefined = fixed.children[0];
    assert.ok(moving instanceof THREE.SkinnedMesh);
    const a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = fixed.geometry.getAttribute("color");
    const b: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = moving.geometry.getAttribute("color");
    assert.ok(a instanceof THREE.BufferAttribute && b instanceof THREE.BufferAttribute);
    const originalA: THREE.TypedArray = a.array;
    const originalB: THREE.TypedArray = b.array;
    const positions: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = moving.geometry.getAttribute("position");
    const edge: number = moving.geometry.userData.automovieSourceVertices.indexOf(1);
    const tip: number = moving.geometry.userData.automovieSourceVertices.indexOf(3);
    const left: IHumanBrowPaint = {
      bodyMesh, side: "left", color: "black", vertices: Uint32Array.of(1), coverage: Float32Array.of(0.5),
    };
    const right: IHumanBrowPaint = {
      bodyMesh, side: "right", color: "red", vertices: Uint32Array.of(3), coverage: Float32Array.of(1),
    };
    painter.apply([]);
    assert.equal(a.array, originalA);
    painter.apply([left, right]);
    const red: number = b.getX(tip);
    const before: number = a.getX(1);
    // Half the vertex is bare skin. One binary32 rounding at unit
    // scale contributes at most 2^-24 to the reconstructed channel.
    const black: THREE.Color = new THREE.Color(0x2a2a2a);
    assert.ok(nclose(before * 0.5, (0.5 + black.r) / 2, 1 / 16777216));
    assert.equal(b.getX(edge), before);
    const buffer: THREE.TypedArray = b.array;
    const changed: IHumanBrowPaint = { ...left, color: "blond" };
    painter.apply([right, changed]);
    assert.equal(b.array, buffer);
    assert.equal(b.getX(edge), a.getX(1));
    assert.ok(a.getX(1) > before);
    assert.equal(b.getX(tip), red);
    assert.equal(a.updateRanges.length, 1);
    assert.equal(b.updateRanges.length, 1);
    const version: number = b.version;
    painter.apply([changed, right]);
    assert.equal(b.version, version);
    assert.throws((): void => painter.apply([{ ...left, bodyMesh: { ...bodyMesh } }]), /different skin/u);
    assert.throws((): void => painter.apply([left, { ...right, vertices: left.vertices }]), /Overlapping/u);
    assert.throws((): void => painter.apply([{ ...left, coverage: Float32Array.of(NaN) }]), /coverage/u);
    assert.equal(b.version, version);
    moving.morphTargetInfluences![0] = 1;
    instance.model.object.updateMatrixWorld(true);
    assert.equal(moving.getVertexPosition(tip, new THREE.Vector3()).z, 0.25);
    assert.equal(b.getX(tip), red);
    assert.equal(moving.geometry.attributes.position, positions);
    painter.apply([{ ...left, coverage: Float32Array.of(0) }, right]);
    assert.equal(a.getX(1), 1);
    assert.equal(b.getX(edge), 1);
    assert.equal(a.getX(2), 0.75);
    assert.equal(b.getX(tip), red);
    painter.dispose();
    assert.equal(a.array, originalA);
    assert.equal(b.array, originalB);
    assert.equal(a.updateRanges.length, 0);
    assert.equal(b.updateRanges.length, 0);
    assert.throws((): void => painter.apply([left]), /active/u);
  } finally {
    painter.dispose();
    instance.dispose();
    template.dispose();
  }
});
