import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanAppearance,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieRigPose,
  IAutoMovieSkinRig,
} from "@automovie/interface";
import {
  AutoMovieRenderPreparedModel,
  AutoMovieRenderSkinnedMesh,
  type IAutoMovieRenderModelInstance,
  type IAutoMovieRenderPreparedModel,
} from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { IHumanLashOutcome } from "../../../internal/eyelashes/IHumanLashOutcome";
import type { IHumanLashShafts } from "../../../internal/eyelashes/IHumanLashShafts";
import type { IHumanLashSkin } from "../../../internal/eyelashes/IHumanLashSkin";
import { DEFAULT_JOINT_AXES } from "../../../internal/humanoid-rom/DEFAULT_JOINT_AXES";
import { appendHumanContactFold } from "../../../internal/test/skin-rig/appendHumanContactFold";
import { createHumanHingeRig } from "../../../internal/test/skin-rig/createHumanHingeRig";
import type { IHumanLashMount } from "./IHumanLashMount";
import { prepareHumanLashMount } from "./prepareHumanLashMount";

type IPair = IAutoMovieHumanAppearance["lashPair"];

interface IFigure {
  readonly skin: IHumanLashSkin;
  readonly template: IAutoMovieRenderPreparedModel;
  readonly instance: IAutoMovieRenderModelInstance;
  readonly root: THREE.Group;
  readonly head: THREE.Object3D;
  readonly body: AutoMovieRenderSkinnedMesh;
}

const identity: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** The head joint, behind and below the eyes, so a turn also carries them. */
const HEAD: AutoMovieVector3Tuple = [-0.05, -0.05, 0];

const NEUTRAL: IAutoMovieRigPose = { root: null, values: [] };

/** The contact fold pressed shut. */
const FOLDED: IAutoMovieRigPose = {
  root: null, values: [{ coordinate: { of: "spine", axis: "flexion" }, value: 150 }],
};

/**
 * Two eyes of seven loops each on spheres about their globe centres: the
 * posterior margin on the lining, the margin strip, the ciliary line and four
 * rings of lid skin, every vertex weighted to the head. The margin is 2 mm
 * deep over the middle of each lid and fades to a tenth at the canthi.
 *
 * @param fold Whether the body also carries a contact fold below the face.
 * @param revision The skin generation's current revision.
 */
function figure(fold: boolean = false, revision: () => string = (): string => "figure"): IFigure {
  const loop: number = 48;
  const owners: string[] = [
    "trunk",
    "eye.pocket", "eyelid.right",
    "eye.pocket.mirror", "eyelid.left",
  ];
  const positions: number[] = [];
  const coordinates: number[] = [];
  const indices: number[] = [];
  const restBones: IAutoMovieResolvedBone[] = [{
    bone: "head", worldPosition: { x: HEAD[0], y: HEAD[1], z: HEAD[2] },
    localRotation: identity, worldRotation: identity,
  }];
  for (const sign of [-1, 1]) {
    const centre: number = 0.032 * sign;
    const lining: number = sign === 1 ? 1 : 3;
    restBones.push({
      bone: sign === 1 ? "rightEye" : "leftEye", worldPosition: { x: 0, y: 0, z: centre },
      localRotation: identity, worldRotation: identity,
    });
    const starts: number[] = [];
    for (let ring: number = 0; ring < 7; ++ring) {
      starts.push(positions.length / 3);
      const widen: number = Math.max(0, ring - 2);
      for (let i: number = 0; i < loop; ++i) {
        const theta: number = (2 * Math.PI * i) / loop;
        const depth: number = 0.002 * Math.min(1, Math.max(0.1, 1.25 * Math.abs(AutoMovieGeometryMath.sin(theta))));
        const radius: number = 0.0145 - (depth * Math.max(0, 2 - ring)) / 2;
        const alpha: number = (0.8 + 0.1 * widen) * AutoMovieGeometryMath.cos(theta);
        const beta: number = (0.3 + 0.25 * widen) * AutoMovieGeometryMath.sin(theta);
        positions.push(
          radius * AutoMovieGeometryMath.cos(beta) * AutoMovieGeometryMath.cos(alpha),
          radius * AutoMovieGeometryMath.sin(beta),
          centre + sign * radius * AutoMovieGeometryMath.cos(beta) * AutoMovieGeometryMath.sin(alpha),
        );
        coordinates.push(ring === 0 ? lining : ring === 1 ? lining + 1 : 0, 0, 0);
      }
    }
    for (let ring: number = 0; ring + 1 < 7; ++ring)
      for (let i: number = 0; i < loop; ++i) {
        const a: number = starts[ring]! + i;
        const b: number = starts[ring]! + ((i + 1) % loop);
        indices.push(a, b, b + loop, a, b + loop, a + loop);
      }
  }
  const count: number = positions.length / 3;
  const bodyMesh: IAutoMovieMesh = {
    positions, indices, normals: null, uvs: null,
    skin: {
      joints: ["head"], method: "dual-quaternion",
      boneIndices: new Array<number>(4 * count).fill(0),
      weights: Array.from({ length: 4 * count }, (_: unknown, i: number): number => i % 4 === 0 ? 1 : 0),
    },
  };
  const rig: IAutoMovieSkinRig = createHumanHingeRig("hips", DEFAULT_JOINT_AXES.flexion, [
    { link: "head", parent: "hips", at: { x: HEAD[0], y: HEAD[1], z: HEAD[2] } },
    ...(fold ? [appendHumanContactFold(bodyMesh, coordinates)] : []),
  ]);
  const model: IAutoMovieModel = {
    id: "lashes", name: null, origin: "generated", asset: null, body: null,
    materials: [{
      id: "skin", name: null, baseColor: { r: 0.5, g: 0.25, b: 0.125, a: 1, hex: null },
      opacity: 1, metallic: 0, roughness: 1, emissive: null, baseColorTexture: null,
    }],
    parts: [{
      id: "body", name: null, material: "skin", attachedBone: null, transform: null,
      geometry: { type: "mesh", mesh: bodyMesh },
    }],
    rig,
  };
  const skin: IHumanLashSkin = {
    get revision(): string { return revision(); },
    bodyMesh, coordinates: Float64Array.from(coordinates), owners, restBones,
    stationSpans: new Float64Array(2 * owners.length),
  };
  const template: IAutoMovieRenderPreparedModel = AutoMovieRenderPreparedModel.prepare(model);
  const instance: IAutoMovieRenderModelInstance = template.instantiate();
  const root: THREE.Group = new THREE.Group();
  root.add(instance.model.object);
  root.updateMatrixWorld(true);
  const head: THREE.Object3D = instance.model.bones.get("head")!;
  const body: THREE.Object3D | undefined = instance.model.parts.get("body");
  assert.ok(body instanceof AutoMovieRenderSkinnedMesh);
  return { skin, template, instance, root, head, body };
}

/** Write the head as a pose writer does, invalidating the cached CPU skin. */
function turn(subject: IFigure, x: number, y: number, z: number): void {
  subject.head.quaternion.setFromEuler(new THREE.Euler(x, y, z));
  subject.root.updateMatrixWorld(true);
  subject.body.invalidatePose();
}

/** The body and the morph region pieces split from it, in drawing order. */
function pieces(body: THREE.Object3D): THREE.Mesh[] {
  return [body, ...body.children].filter(
    (piece: THREE.Object3D): piece is THREE.Mesh => piece instanceof THREE.Mesh &&
      (piece === body || piece.userData.automovieMorphRegion === true),
  );
}

function pair(left: number, right: number, color: IPair["left"]["color"] = "black"): IPair {
  return { left: { color, length: left }, right: { color, length: right } };
}

function lashes(instance: IAutoMovieRenderModelInstance): THREE.Mesh<THREE.BufferGeometry, THREE.Material>[] {
  return instance.model.object.children.filter(
    (child: THREE.Object3D): child is THREE.Mesh<THREE.BufferGeometry, THREE.Material> =>
      child instanceof THREE.Mesh && child.name.startsWith("lashes."),
  );
}

test("mounted lashes follow the skinned lids of a turned head and release on disposal", (): void => {
  const subject: IFigure = figure();
  const { skin, template, instance, head, body }: IFigure = subject;
  try {
    const mount: IHumanLashMount = prepareHumanLashMount(skin, instance);
    assert.ok(mount.apply(pair(12, 12), "tube").success);
    assert.deepEqual(
      lashes(instance).map((mesh: THREE.Mesh): [string, boolean] => [mesh.name, mesh.visible]),
      [["lashes.left.tube", false], ["lashes.right.tube", false]],
    );
    mount.update();
    assert.ok(lashes(instance).every((mesh: THREE.Mesh): boolean => mesh.visible));

    // At rest the drawn lids are the prepared ones rounded to float32.
    const rest: IHumanLashShafts[] = (["left", "right"] as const).map((side: "left" | "right"): IHumanLashShafts => {
      const drawn: IHumanLashMount.IDrawn = mount.read(side)!;
      const exact: IHumanLashShafts = drawn.set.sample(skin.bodyMesh.positions);
      for (let i: number = 0; i < exact.points.length; ++i)
        assert.ok(Math.abs(drawn.shafts.points[i]! - exact.points[i]!) <= 1e-7);
      return { points: drawn.shafts.points.slice() };
    });
    const corners: Float32Array[] = lashes(instance).map(
      (mesh: THREE.Mesh): Float32Array => Float32Array.from(mesh.geometry.getAttribute("position").array),
    );

    // Skinning carries a fully head-weighted vertex by the head's world motion.
    const before: THREE.Matrix4 = head.matrixWorld.clone();
    turn(subject, 0.3, 0.6, -0.2);
    mount.update();
    const motion: THREE.Matrix4 = body.matrixWorld.clone().invert()
      .multiply(head.matrixWorld).multiply(before.invert()).multiply(body.matrixWorld);
    const moved: THREE.Vector3 = new THREE.Vector3();
    (["left", "right"] as const).forEach((side: "left" | "right", index: number): void => {
      const points: Float64Array = mount.read(side)!.shafts.points;
      for (let i: number = 0; i < points.length; i += 3) {
        moved.fromArray(rest[index]!.points, i).applyMatrix4(motion);
        assert.ok(moved.distanceTo(new THREE.Vector3().fromArray(points, i)) <= 1e-7);
      }
      const drawn: ArrayLike<number> = lashes(instance)[index]!.geometry.getAttribute("position").array;
      for (let i: number = 0; i < drawn.length; i += 3) {
        moved.fromArray(corners[index]!, i).applyMatrix4(motion);
        assert.ok(moved.distanceTo(new THREE.Vector3(drawn[i], drawn[i + 1], drawn[i + 2])) <= 1e-7);
      }
    });

    // A dye swaps the surface only; a representation or a length rebuilds its side alone.
    const [left, right]: THREE.Mesh<THREE.BufferGeometry, THREE.Material>[] = lashes(instance);
    const geometry: THREE.BufferGeometry = left!.geometry;
    const black: THREE.Material = left!.material;
    mount.apply({ left: { color: "red", length: 12 }, right: { color: "black", length: 12 } }, "tube");
    assert.equal(mount.read("left")!.set.color, "red");
    assert.equal(mount.read("right")!.set.color, "black");
    assert.equal(left!.geometry, geometry);
    assert.notEqual(left!.material, black);
    assert.equal(right!.material, black);
    mount.apply(pair(12, 10), "tube");
    assert.equal(lashes(instance)[0], left);
    assert.notEqual(lashes(instance)[1], right);
    let released: number = 0;
    function count(): void {
      ++released;
    }
    for (const mesh of lashes(instance)) mesh.geometry.addEventListener("dispose", count);
    mount.apply(pair(0, 10), "ribbon");
    assert.deepEqual(lashes(instance).map((mesh: THREE.Mesh): string => mesh.name), ["lashes.right.ribbon"]);
    assert.equal(released, 2);
    assert.equal(mount.read("left"), undefined);
    mount.update();

    lashes(instance)[0]!.geometry.addEventListener("dispose", count);
    mount.dispose();
    mount.dispose();
    assert.equal(released, 3);
    assert.equal(lashes(instance).length, 0);
    assert.throws((): void => mount.update(), /disposed/u);
  } finally {
    instance.dispose();
    template.dispose();
  }
});

test("mounted lash cards follow a turned head and own the surface that shows their picture", (): void => {
  const subject: IFigure = figure();
  const { skin, template, instance, head, body }: IFigure = subject;
  try {
    const mount: IHumanLashMount = prepareHumanLashMount(skin, instance);
    assert.ok(mount.apply(pair(10, 10), "card").success);
    mount.update();
    const [left, right]: THREE.Mesh<THREE.BufferGeometry, THREE.Material>[] = lashes(instance);
    assert.deepEqual([left!.name, right!.name], ["lashes.left.card", "lashes.right.card"]);
    const rest: Float32Array = Float32Array.from(left!.geometry.getAttribute("position").array);
    const before: THREE.Matrix4 = head.matrixWorld.clone();
    turn(subject, 0.3, 0.6, -0.2);
    mount.update();
    const motion: THREE.Matrix4 = body.matrixWorld.clone().invert()
      .multiply(head.matrixWorld).multiply(before.invert()).multiply(body.matrixWorld);
    const drawn: ArrayLike<number> = left!.geometry.getAttribute("position").array;
    for (let i: number = 0; i < rest.length; i += 3)
      assert.ok(new THREE.Vector3().fromArray(rest, i).applyMatrix4(motion)
        .distanceTo(new THREE.Vector3(drawn[i], drawn[i + 1], drawn[i + 2])) <= 1e-7);

    // A dye redraws the picture of its side and keeps the cards.
    let released: number = 0;
    const [geometry, dyed, kept]: [THREE.BufferGeometry, THREE.Material, THREE.Material] =
      [left!.geometry, left!.material, right!.material];
    for (const material of [dyed, kept]) material.addEventListener("dispose", (): void => { ++released; });
    mount.apply({ left: { color: "red", length: 10 }, right: { color: "black", length: 10 } }, "card");
    assert.equal(mount.read("left")!.set.color, "red");
    assert.equal(mount.read("right")!.set.color, "black");
    assert.equal(lashes(instance)[0], left);
    assert.equal(left!.geometry, geometry);
    assert.notEqual(left!.material, dyed);
    assert.equal(right!.material, kept);
    assert.equal(released, 1);
    mount.dispose();
    assert.equal(released, 2);
    assert.equal(lashes(instance).length, 0);
  } finally {
    instance.dispose();
    template.dispose();
  }
});

test("contact projected onto the drawn body keeps the lash mount and its lids", (): void => {
  const { skin, template, instance, body }: IFigure = figure(true);
  try {
    const mount: IHumanLashMount = prepareHumanLashMount(skin, instance);
    mount.apply(pair(10, 10), "ribbon");
    mount.update();
    const rest: Float64Array[] = (["left", "right"] as const).map(
      (side: "left" | "right"): Float64Array => mount.read(side)!.shafts.points.slice(),
    );
    function same(reader: IHumanLashMount): void {
      (["left", "right"] as const).forEach((side: "left" | "right", index: number): void =>
        assert.deepEqual(reader.read(side)!.shafts.points, rest[index]));
    }
    // The fold's contact copies the pieces it writes, though no rest shape changed.
    const prepared: THREE.BufferGeometry[] = pieces(body).map(
      (piece: THREE.Mesh): THREE.BufferGeometry => piece.geometry,
    );
    instance.applyPose(FOLDED);
    assert.ok(pieces(body).some((piece: THREE.Mesh, index: number): boolean => piece.geometry !== prepared[index]));
    // The spine moves no lid, folded or back at neutral.
    mount.update();
    same(mount);
    instance.applyPose(NEUTRAL);
    mount.update();
    same(mount);
    assert.equal(instance.shapeRevision, 0);

    // A mount on the folded instance reads the same lids.
    instance.applyPose(FOLDED);
    mount.dispose();
    const late: IHumanLashMount = prepareHumanLashMount(skin, instance);
    try {
      late.apply(pair(10, 10), "ribbon");
      late.update();
      same(late);
    } finally {
      late.dispose();
    }
  } finally {
    instance.dispose();
    template.dispose();
  }
});

test.each([
  ["rest positions", (skin: IHumanLashSkin, instance: IAutoMovieRenderModelInstance): void =>
    instance.applyShape({ positions: new Map([["body", skin.bodyMesh.positions.map(
      (value: number, index: number): number => index % 3 === 1 ? value + 0.001 : value,
    )]]) })],
  // The rest of a link leaves every drawn buffer in place.
  ["a head rest", (_: IHumanLashSkin, instance: IAutoMovieRenderModelInstance): void =>
    instance.applyShape({ rig: createHumanHingeRig("hips", DEFAULT_JOINT_AXES.flexion, [
      { link: "head", parent: "hips", at: { x: HEAD[0], y: HEAD[1] + 0.001, z: HEAD[2] } },
    ]) })],
] as const)("a rewrite of %s retires the lash mount", (
  _: string,
  reshape: (skin: IHumanLashSkin, instance: IAutoMovieRenderModelInstance) => void,
): void => {
  const { skin, template, instance }: IFigure = figure();
  try {
    const mount: IHumanLashMount = prepareHumanLashMount(skin, instance);
    mount.apply(pair(10, 10), "ribbon");
    mount.update();
    reshape(skin, instance);
    assert.throws((): void => mount.update(), /rest shape/u);
    assert.throws((): IHumanLashOutcome => mount.apply(pair(10, 10), "ribbon"), /rest shape/u);
    assert.throws((): IHumanLashMount => prepareHumanLashMount(skin, instance), /rest shape/u);
    mount.dispose();
  } finally {
    instance.dispose();
    template.dispose();
  }
});

test("a replaced skin generation or a disposed instance retires the lash mount", (): void => {
  let revision: string = "figure";
  const { skin, template, instance }: IFigure = figure(false, (): string => revision);
  try {
    const mount: IHumanLashMount = prepareHumanLashMount(skin, instance);
    mount.apply(pair(10, 10), "ribbon");
    revision = "edited";
    assert.throws((): void => mount.update(), /Stale lash skin generation/u);
    revision = "figure";
    mount.update();
    instance.dispose();
    assert.throws((): void => mount.update(), /disposed/u);
    mount.dispose();
  } finally {
    instance.dispose();
    template.dispose();
  }
});
