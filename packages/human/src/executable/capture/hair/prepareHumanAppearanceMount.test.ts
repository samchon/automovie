import type {
  IAutoMovieHumanScalpHair,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieResolvedBone,
  IAutoMovieRigPose,
  IAutoMovieSkinRig,
  IAutoMovieTransform,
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

import { DEFAULT_JOINT_AXES } from "../../../internal/humanoid-rom/DEFAULT_JOINT_AXES";
import { appendHumanContactFold } from "../../../internal/test/skin-rig/appendHumanContactFold";
import { createHumanHingeRig } from "../../../internal/test/skin-rig/createHumanHingeRig";
import type { IHumanAppearanceChoice } from "./IHumanAppearanceChoice";
import type { IHumanAppearanceMount } from "./IHumanAppearanceMount";
import { prepareHumanAppearanceMount } from "./prepareHumanAppearanceMount";

type ISkin = Parameters<typeof prepareHumanAppearanceMount>[0];

interface IFigure {
  readonly skin: ISkin;
  readonly template: IAutoMovieRenderPreparedModel;
  readonly instance: IAutoMovieRenderModelInstance;
  readonly root: THREE.Group;
  readonly head: THREE.Object3D;
  readonly body: AutoMovieRenderSkinnedMesh;
  /** Body indices of the cranial box triangles. */
  readonly scalp: number[];
}

const identity: IAutoMovieTransform["rotation"] = { x: 0, y: 0, z: 0, w: 1 };
const crop: IAutoMovieHumanScalpHair = {
  style: "crop", length: 18, curl: "I", hairline: "round", color: "brown",
};
const NEUTRAL: IAutoMovieRigPose = { root: null, values: [] };

test("a dye change tints the exposed scalp without regrowing hair and restores the original skin", (): void => {
  const { skin, instance, template, body } = figure();
  const mount = prepareHumanAppearanceMount(skin, instance);
  const attribute = body.geometry.getAttribute("color") as THREE.BufferAttribute;
  const original = attribute.array;
  const bare = Array.from(original);
  try {
    const show = (color: "black" | "red"): number[] => {
      mount.apply({ hair: { ...crop, density: 20, color } });
      return Array.from(attribute.array);
    };
    const dark = show("black");
    const red = show("red");
    assert.ok(red.some((value, i) => i % 3 === 0 && value > dark[i]!));
    assert.deepEqual(show("black"), dark);
    assert.equal(mount.profile.hair.cuts, 1);
    assert.deepEqual(Array.from(original), bare);
    mount.apply({ hair: { ...crop, length: 0 } });
    assert.equal(attribute.array, original);
    assert.deepEqual(show("red"), red);
  } finally {
    mount.dispose();
    instance.dispose();
    template.dispose();
  }
  assert.equal(attribute.array, original);
});

/** The contact fold pressed shut. */
const FOLDED: IAutoMovieRigPose = {
  root: null, values: [{ coordinate: { of: "spine", axis: "flexion" }, value: 150 }],
};

/**
 * Two rounded brow ridges with lid ports in front of a quarter-metre cranial
 * box, all weighted to a head joint behind the eyes. The box encloses the scalp
 * ray origin, so every hairline ray meets it before the ridges. Its corners are
 * binary fractions, exact in float32.
 *
 * @param revision The skin generation's current revision.
 * @param fold Whether the body also carries a contact fold below the head.
 */
function figure(revision: () => string = (): string => "figure", fold: boolean = false): IFigure {
  const positions: number[] = [];
  const indices: number[] = [];
  const coordinates: number[] = [];
  const owners: string[] = ["trunk", "eye.pocket", "eyelid.right", "eye.pocket.mirror", "eyelid.left"];
  function rest(bone: IAutoMovieResolvedBone["bone"], x: number, y: number, z: number): IAutoMovieResolvedBone {
    return { bone, worldPosition: { x, y, z }, localRotation: identity, worldRotation: identity };
  }
  const restBones: IAutoMovieResolvedBone[] = [
    rest("neck", -0.125, -0.25, 0), rest("head", -0.125, -0.0625, 0),
  ];
  function vertex(owner: number, x: number, y: number, z: number): number {
    coordinates.push(owner, 0, 0);
    return positions.push(x / 1000, y / 1000, z / 1000) / 3 - 1;
  }
  for (const sign of [-1, 1]) {
    const eye: "leftEye" | "rightEye" = sign === 1 ? "rightEye" : "leftEye";
    const centre: number = 20 * sign;
    const owner: number = sign === 1 ? 1 : 3;
    restBones.push(rest(eye, 0, 0, centre / 1000));
    const port: number = vertex(owner + 1, 15, 6, centre);
    const loop: number[] = [
      vertex(owner, 10, 0, centre - 10), vertex(owner, 10, 4, centre),
      vertex(owner, 10, 0, centre + 10), vertex(owner, 10, -4, centre),
    ];
    for (let i: number = 0; i < loop.length; ++i)
      indices.push(loop[i]!, loop[(i + 1) % loop.length]!, port);
    // The brow reaches past the lateral corner of its eye.
    const low: number = sign === 1 ? -18 : -26;
    for (let y: number = 3; y <= 34; ++y)
      for (let z: number = low; z <= low + 44; ++z) {
        const k: number = vertex(0, 20 - (y - 22) * (y - 22) / 40, y, centre + z);
        if (y !== 3 && z !== low) indices.push(k - 46, k - 1, k, k - 46, k, k - 45);
      }
  }
  const box: THREE.BoxGeometry = new THREE.BoxGeometry(0.25, 0.25, 0.25).translate(-0.125, 0, 0);
  const start: number = positions.length / 3;
  for (const value of box.getAttribute("position").array) positions.push(value);
  for (let i: number = start; i < positions.length / 3; ++i) coordinates.push(0, 0, 0);
  const scalp: number[] = Array.from(box.index!.array, (i: number): number => start + i);
  indices.push(...scalp);
  box.dispose();
  const count: number = positions.length / 3;
  const bodyMesh: IAutoMovieMesh = {
    positions, indices, normals: null, uvs: null,
    colors: new Array<number>(3 * count).fill(1),
    skin: {
      joints: ["head"], method: "dual-quaternion",
      boneIndices: new Array<number>(4 * count).fill(0),
      weights: Array.from({ length: 4 * count }, (_: unknown, i: number): number => i % 4 === 0 ? 1 : 0),
    },
  };
  const rig: IAutoMovieSkinRig = createHumanHingeRig("hips", DEFAULT_JOINT_AXES.flexion, [
    { link: "head", parent: "hips", at: { x: -0.125, y: -0.0625, z: 0 } },
    ...(fold ? [appendHumanContactFold(bodyMesh, coordinates)] : []),
  ]);
  const model: IAutoMovieModel = {
    id: "appearance", name: null, origin: "generated", asset: null, body: null,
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
  const skin: ISkin = {
    get revision(): string { return revision(); },
    bodyMesh, coordinates: Float64Array.from(coordinates), owners, restBones, model,
    // The cranial box ends at the chin.
    mouth: { menton: [0, -125] },
  };
  const template: IAutoMovieRenderPreparedModel = AutoMovieRenderPreparedModel.prepare(model);
  const instance: IAutoMovieRenderModelInstance = template.instantiate();
  const root: THREE.Group = new THREE.Group();
  root.rotation.y = -Math.PI / 2;
  root.add(instance.model.object);
  root.updateMatrixWorld(true);
  const head: THREE.Object3D = instance.model.bones.get("head")!;
  const body: THREE.Object3D | undefined = instance.model.parts.get("body");
  assert.ok(body instanceof AutoMovieRenderSkinnedMesh);
  return { skin, template, instance, root, head, body, scalp };
}

/** Write the head as a pose writer does, invalidating the cached CPU skin. */
function turn(figure: IFigure, x: number, y: number, z: number): void {
  figure.head.quaternion.setFromEuler(new THREE.Euler(x, y, z));
  figure.root.updateMatrixWorld(true);
  figure.body.invalidatePose();
}

/** The body and the morph region pieces split from it, in drawing order. */
function pieces(body: THREE.Object3D): THREE.Mesh[] {
  return [body, ...body.children].filter(
    (piece: THREE.Object3D): piece is THREE.Mesh => piece instanceof THREE.Mesh &&
      (piece === body || piece.userData.automovieMorphRegion === true),
  );
}

function drawn(head: THREE.Object3D): THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial> {
  const mesh: THREE.Object3D | undefined = head.children[0];
  assert.ok(mesh instanceof THREE.Mesh && mesh.material instanceof THREE.MeshPhysicalMaterial);
  return mesh as THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>;
}

/** The drawn brows, left first. */
function brows(instance: IAutoMovieRenderModelInstance): THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>[] {
  return instance.model.object.children.filter(
    (child: THREE.Object3D): child is THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial> =>
      child instanceof THREE.Mesh && child.name.startsWith("brows."),
  );
}

/** Corners of one hair of 18 mm: three rows of two. */
const HAIR: number = 6;

/**
 * Bytes of a cut's buffer: fourteen float32 a corner and one uint32 an index
 * entry. The corner keeps its place, normal, picture place and colour, and its
 * way from the middle of the hair, by which thin strands are drawn. Two
 * triangles join two rows of a ribbon, once for each of its sides.
 */
function bytes(guides: number): number {
  return guides * (HAIR * 14 * 4 + 12 * (HAIR / 2 - 1) * 4);
}

/** Hairs that a geometry's draw range shows. */
function countHairs(geometry: THREE.BufferGeometry): number {
  return Math.min(geometry.index!.count, geometry.drawRange.count) / (12 * (HAIR / 2 - 1));
}

/**
 * Largest distance from a hair's root to the same barycentric point of the
 * cranial triangle it lies on, skinned on the CPU by Three, over some 200 hairs
 * of the whole cut.
 */
function misregistration(figure: IFigure, hair: THREE.Mesh): number {
  const positions: number[] | Float32Array = figure.skin.bodyMesh.positions;
  const corners: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    hair.geometry.getAttribute("position");
  let worst: number = 0;
  assert.equal(corners.count % HAIR, 0);
  const guides: number = corners.count / HAIR;
  for (let guide: number = 0; guide < guides; guide += Math.ceil(guides / 200)) {
    const i: number = guide * HAIR;
    const root: THREE.Vector3 = new THREE.Vector3().fromBufferAttribute(corners, i)
      .add(new THREE.Vector3().fromBufferAttribute(corners, i + 1)).multiplyScalar(0.5);
    let expected: THREE.Vector3 | undefined;
    for (let t: number = 0; t < figure.scalp.length && expected === undefined; t += 3) {
      const [a, b, c]: THREE.Vector3[] = [0, 1, 2].map((k: number): THREE.Vector3 =>
        new THREE.Vector3().fromArray(positions, 3 * figure.scalp[t + k]!));
      const triangle: THREE.Triangle = new THREE.Triangle(a, b, c);
      if (Math.abs(triangle.getPlane(new THREE.Plane()).distanceToPoint(root)) > 1e-6) continue;
      const weights: THREE.Vector3 | null = triangle.getBarycoord(root, new THREE.Vector3());
      if (weights === null || Math.min(weights.x, weights.y, weights.z) < -1e-6) continue;
      expected = new THREE.Vector3();
      for (let k: number = 0; k < 3; ++k)
        expected.addScaledVector(figure.body.localToWorld(
          figure.body.getVertexPosition(figure.scalp[t + k]!, new THREE.Vector3()),
        ), weights.getComponent(k));
    }
    assert.ok(expected !== undefined, "A root left the cranial box.");
    worst = Math.max(worst, hair.localToWorld(root).distanceTo(expected));
  }
  return worst;
}

test("hair mounted on a turned head follows the skinned scalp and keeps its guides across dyes", (): void => {
  const subject: IFigure = figure();
  const { skin, template, instance, head }: IFigure = subject;
  try {
    turn(subject, 0.3, 0.6, -0.2);
    const mount: IHumanAppearanceMount = prepareHumanAppearanceMount(skin, instance);
    mount.apply({ hair: crop });
    const mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial> = drawn(head);
    assert.equal(mesh.name, "scalp.strands");
    // Float32 corners near a quarter metre round below 0.1 micrometre.
    assert.ok(misregistration(subject, mesh) < 1e-6);
    turn(subject, -0.4, -0.9, 0.5);
    assert.ok(misregistration(subject, mesh) < 1e-6);

    const cards: THREE.BufferGeometry = mesh.geometry;
    const brown: THREE.MeshPhysicalMaterial = mesh.material;
    const snapshot: number[] = Array.from(cards.getAttribute("position").array);
    mount.apply({ hair: { ...crop, color: "red" } });
    const red: THREE.MeshPhysicalMaterial = mesh.material;
    assert.equal(mesh.geometry, cards);
    assert.notEqual(red, brown);
    // The strands' shades serve every single dye.
    assert.ok(brown.vertexColors && red.vertexColors);
    const guides: number = countHairs(cards);
    assert.deepEqual({ ...mount.profile.hair }, { cuts: 1, bytes: bytes(guides), guides, materials: 2 });
    // Gray hair holds two colours of strand, so it has a buffer of its own.
    mount.apply({ hair: { ...crop, color: "gray" } });
    assert.notEqual(mesh.geometry, cards);
    const shades: ArrayLike<number> = mesh.geometry.getAttribute("color").array;
    const tints: Set<number> = new Set();
    for (let i: number = 0; i < shades.length; i += 3 * HAIR) tints.add(Number((shades[i]! / shades[i + 2]!).toFixed(4)));
    assert.equal(tints.size, 2);
    assert.deepEqual(Array.from(mesh.geometry.getAttribute("position").array), snapshot);
    mount.apply({ hair: crop });
    const again: THREE.BufferGeometry = mesh.geometry;
    mount.apply(undefined);
    assert.equal(head.children.length, 0);
    assert.equal(mount.profile.hair.guides, 0);
    mount.apply({ hair: crop });
    assert.equal(drawn(head), mesh);
    assert.equal(mesh.geometry, again);
    assert.equal(mesh.material, brown);

    let released: number = 0;
    function count(): void { ++released; }
    for (const resource of [again, brown, red]) resource.addEventListener("dispose", count);
    // A new cut grows its own hairs. Showing it releases the replaced cut.
    mount.apply({ hair: { ...crop, style: "short" } });
    assert.equal(released, 1);
    assert.equal(mount.profile.hair.cuts, 4);
    assert.equal(mount.profile.hair.guides, guides);
    assert.equal(mount.profile.hair.bytes, bytes(guides));
    mount.apply({ hair: crop });
    assert.deepEqual(Array.from(mesh.geometry.getAttribute("position").array), snapshot);
    mount.dispose();
    mount.dispose();
    assert.equal(head.children.length, 0);
    assert.equal(released, 3);
  } finally {
    instance.dispose();
    template.dispose();
  }
});

test("hair draws skip unchanged brow binding and brow edits preserve the mounted cut", (): void => {
  let checks: number = 0;
  const { skin, template, instance, head, body }: IFigure = figure((): string => {
    ++checks;
    return "figure";
  });
  const mount: IHumanAppearanceMount = prepareHumanAppearanceMount(skin, instance);
  try {
    // White leaves the skin at its original pigment, isolating shadow below.
    const hair: IAutoMovieHumanScalpHair = { ...crop, color: "white" };
    const browPair: NonNullable<IHumanAppearanceChoice["browPair"]> = {
      left: { color: "brown" }, right: { color: "brown" },
    };
    const color: THREE.BufferAttribute = body.geometry.getAttribute("color") as THREE.BufferAttribute;
    const own: THREE.TypedArray = color.array;
    const bare: number[] = Array.from(own);
    mount.apply({ hair, browPair });
    // The skin darkens under the hair, down to the least light a cut leaves.
    const shaded: number[] = Array.from(color.array);
    assert.ok(Math.min(...shaded) >= 0.4 - 1e-6 && Math.min(...shaded) < 0.95 && Math.max(...shaded) === 1);
    const mesh: THREE.Mesh = drawn(head);
    const original: THREE.Material | THREE.Material[] = mesh.material;
    const [left, right]: ReturnType<typeof brows> = brows(instance);
    assert.deepEqual([left!.name, right!.name], ["brows.left", "brows.right"]);
    const hairs: THREE.BufferGeometry = left!.geometry;
    const brown: THREE.MeshPhysicalMaterial = left!.material;
    checks = 0;
    hair.color = "red";
    mount.apply({ hair, browPair });
    hair.length = 24;
    mount.apply({ hair, browPair });
    assert.equal(checks, 2);
    const version: number = color.version;
    assert.notEqual(mesh.material, original);
    assert.equal(left!.material, brown);
    const geometry: THREE.BufferGeometry = mesh.geometry;
    const other: THREE.MeshPhysicalMaterial = right!.material;
    browPair.left.color = "red";
    mount.apply({ hair, browPair });
    // A dye keeps the hairs of its side.
    assert.deepEqual(brows(instance), [left, right]);
    assert.equal(left!.geometry, hairs);
    assert.notEqual(left!.material, brown);
    assert.equal(right!.material, other);
    assert.equal(mesh.geometry, geometry);
    assert.equal(mount.profile.hair.cuts, 2);
    assert.deepEqual({ ...mount.profile.brow }, { margins: 1, lines: 2, hairs: 2 });
    browPair.left.thickness = 1.2;
    mount.apply({ hair, browPair });
    assert.deepEqual({ ...mount.profile.brow }, { margins: 1, lines: 2, hairs: 3 });
    assert.equal(left!.parent, null);
    assert.equal(brows(instance).length, 2);
    browPair.left.density = 0;
    mount.apply({ hair, browPair });
    assert.deepEqual(brows(instance), [right]);
    // A brow leaves the skin's colours alone, and shaving brings its own back.
    assert.equal(color.version, version);
    mount.apply({ browPair });
    assert.equal(color.array, own);
    assert.deepEqual(Array.from(own), bare);
  } finally {
    mount.dispose();
    instance.dispose();
    template.dispose();
  }
});

test("brows appear once posed and follow a turned head", (): void => {
  const subject: IFigure = figure();
  const { skin, template, instance, root, head, body }: IFigure = subject;
  try {
    const mount: IHumanAppearanceMount = prepareHumanAppearanceMount(skin, instance);
    mount.apply({ browPair: { left: { color: "brown" }, right: { color: "brown" } } });
    const shown: ReturnType<typeof brows> = brows(instance);
    assert.equal(shown.length, 2);
    assert.ok(shown.every((mesh: THREE.Mesh): boolean => !mesh.visible));
    mount.update();
    assert.ok(shown.every((mesh: THREE.Mesh): boolean => mesh.visible));
    const rest: Float32Array[] = shown.map(
      (mesh: THREE.Mesh): Float32Array => Float32Array.from(mesh.geometry.getAttribute("position").array),
    );
    const before: THREE.Matrix4 = head.matrixWorld.clone();
    turn(subject, 0.3, 0.6, -0.2);
    mount.update();
    root.updateMatrixWorld(true);
    // The head carries its skin rigidly, so it carries the brows likewise.
    const moved: THREE.Matrix4 = head.matrixWorld.clone().multiply(before.invert()).multiply(body.matrixWorld);
    const point: THREE.Vector3 = new THREE.Vector3();
    const expected: THREE.Vector3 = new THREE.Vector3();
    shown.forEach((mesh: THREE.Mesh, index: number): void => {
      const positions: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = mesh.geometry.getAttribute("position");
      for (let i: number = 0; i < positions.count; ++i) {
        mesh.localToWorld(point.fromBufferAttribute(positions, i));
        expected.fromArray(rest[index]!, 3 * i).applyMatrix4(moved);
        // Float32 corners near a quarter metre round below 0.1 micrometre.
        assert.ok(point.distanceTo(expected) < 1e-6);
      }
    });
    mount.dispose();
    assert.equal(brows(instance).length, 0);
    assert.throws((): void => mount.update(), /disposed/u);
  } finally {
    instance.dispose();
    template.dispose();
  }
});

test("an appearance outside its ranges is drawn and named, by one mount per live instance", (): void => {
  let revision: string = "figure";
  const { skin, template, instance, head }: IFigure = figure((): string => revision);
  try {
    const mount: IHumanAppearanceMount = prepareHumanAppearanceMount(skin, instance);
    assert.throws((): IHumanAppearanceMount => prepareHumanAppearanceMount(skin, instance), /already carries/u);
    assert.deepEqual(mount.findings, []);
    mount.apply({ hair: crop });
    const shown: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial> = drawn(head);
    const geometry: THREE.BufferGeometry = shown.geometry;
    const brow = { color: "black", thickness: 1.3, density: 0.95 } as const;
    const look: IHumanAppearanceChoice = {
      hair: { style: "short", length: 18, curl: "I", hairline: "round", color: "black" },
      browPair: { left: brow, right: brow },
    };
    mount.apply(look);
    assert.deepEqual(mount.findings, []);
    assert.equal(mount.profile.hair.cuts, 2);
    assert.notEqual(shown.geometry, geometry);
    assert.equal(brows(instance).length, 2);
    assert.deepEqual({ ...mount.profile.brow }, { margins: 1, lines: 2, hairs: 2 });

    mount.dispose();
    assert.equal(brows(instance).length, 0);
    assert.equal(head.children.length, 0);
    assert.throws((): void => mount.apply(undefined), /disposed/u);
    const next: IHumanAppearanceMount = prepareHumanAppearanceMount(skin, instance);
    try {
      next.apply({ hair: crop });
      revision = "edited";
      assert.throws((): void => next.apply({ hair: crop }), /Retired/u);
      revision = "figure";
      next.apply({ hair: crop });
      instance.applyShape({ rig: createHumanHingeRig("hips", DEFAULT_JOINT_AXES.flexion, [
        { link: "head", parent: "hips", at: { x: -0.125, y: -0.05, z: 0 } },
      ]) });
      assert.throws((): void => next.apply({ hair: crop }), /rest shape/u);
    } finally {
      next.dispose();
    }
  } finally {
    instance.dispose();
    template.dispose();
  }
});

test("contact projected onto the drawn body keeps the appearance mount until a rest edit", (): void => {
  const { skin, template, instance, head, body }: IFigure = figure(undefined, true);
  try {
    // The fold's contact copies the pieces it writes, though no rest shape changed.
    const prepared: THREE.BufferGeometry[] = pieces(body).map(
      (piece: THREE.Mesh): THREE.BufferGeometry => piece.geometry,
    );
    instance.applyPose(FOLDED);
    assert.ok(pieces(body).some((piece: THREE.Mesh, index: number): boolean => piece.geometry !== prepared[index]));
    const mount: IHumanAppearanceMount = prepareHumanAppearanceMount(skin, instance);
    assert.equal(instance.shapeRevision, 0);
    try {
      mount.apply({ hair: crop });
      const shown: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial> = drawn(head);
      const corners: number[] = Array.from(shown.geometry.getAttribute("position").array);
      instance.applyPose(NEUTRAL);
      mount.apply({ hair: crop });
      assert.equal(drawn(head), shown);
      assert.deepEqual(Array.from(shown.geometry.getAttribute("position").array), corners);
      const raised: number[] = Array.from(
        skin.bodyMesh.positions,
        (value: number, index: number): number => index % 3 === 1 ? value + 0.001 : value,
      );
      instance.applyShape({ positions: new Map([["body", raised]]) });
      assert.throws((): void => mount.apply({ hair: crop }), /rest shape/u);
    } finally {
      mount.dispose();
    }
    assert.throws((): IHumanAppearanceMount => prepareHumanAppearanceMount(skin, instance), /rest shape/u);
  } finally {
    instance.dispose();
    template.dispose();
  }
});

test("distance thins nested guides and widens them without a new cut, and full detail returns", (): void => {
  const { skin, template, instance, head }: IFigure = figure();
  const mount: IHumanAppearanceMount = prepareHumanAppearanceMount(skin, instance);
  try {
    mount.apply({ hair: crop });
    const mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial> = drawn(head);
    const geometry: THREE.BufferGeometry = mesh.geometry;
    const indices: number[] = Array.from(geometry.index!.array);
    const guides: number = countHairs(geometry);
    const half: number = Math.floor(guides / 2);
    const plain: THREE.Vector3[] = [0, 1].map((i: number): THREE.Vector3 =>
      mesh.getVertexPosition(i, new THREE.Vector3()));

    // Within the near distance nothing is added to the buffers.
    mount.apply({ hair: crop }, 1);
    assert.equal(geometry.morphAttributes.position, undefined);
    mount.apply({ hair: crop }, 3);
    assert.equal(countHairs(geometry), Math.floor(0.75 * guides));
    mount.apply({ hair: crop }, 5);
    assert.equal(countHairs(geometry), half);
    // The nearer half covers both sides of the head as the whole does. Drawn
    // without replacement, its right share strays by less than 0.02.
    const places: ArrayLike<number> = geometry.getAttribute("position").array;
    let right: number = 0;
    for (let guide: number = 0; guide < half; ++guide) if (places[3 * HAIR * guide + 2]! > 0) ++right;
    assert.ok(Math.abs(right / half - 0.5) < 0.02);
    const wide: THREE.Vector3[] = [0, 1].map((i: number): THREE.Vector3 =>
      mesh.getVertexPosition(i, new THREE.Vector3()));
    // Two root corners move apart to twice the width about a fixed root.
    // Float32 corners near a quarter metre round below 0.1 micrometre.
    assert.ok(Math.abs(wide[0]!.distanceTo(wide[1]!) - 2 * plain[0]!.distanceTo(plain[1]!)) < 1e-6);
    assert.ok(wide[0]!.add(wide[1]!).distanceTo(plain[0]!.clone().add(plain[1]!)) < 1e-6);
    // Three float32 per corner join the resident bytes.
    assert.equal(mount.profile.hair.bytes, bytes(guides) + guides * HAIR * 12);

    // A dye keeps the distance, and returning to full detail draws every hair.
    mount.apply({ hair: { ...crop, color: "red" } }, 5);
    assert.equal(countHairs(geometry), half);
    mount.apply({ hair: crop });
    assert.equal(mesh.geometry, geometry);
    assert.equal(countHairs(geometry), guides);
    assert.deepEqual(Array.from(geometry.index!.array), indices);
    assert.ok(mesh.getVertexPosition(0, new THREE.Vector3()).equals(plain[0]!));
    assert.equal(mount.profile.hair.cuts, 1);
    mount.apply({ hair: crop }, 0);
    assert.throws((): void => mount.apply({ hair: crop }, -1), /camera distance/u);
    assert.equal(mount.profile.hair.cuts, 1);
    assert.equal(mesh.geometry, geometry);
    assert.equal(countHairs(geometry), guides);
    // A new cut takes the distance at once.
    mount.apply({ hair: { ...crop, style: "short" } }, 5);
    assert.equal(countHairs(mesh.geometry), half);
  } finally {
    mount.dispose();
    instance.dispose();
    template.dispose();
  }
});

test("draped cuts and shaped hairlines replace the shown crop, and one past the shoulders is named", (): void => {
  const { skin, template, instance, head }: IFigure = figure();
  const mount: IHumanAppearanceMount = prepareHumanAppearanceMount(skin, instance);
  try {
    mount.apply({ hair: crop });
    const shown: THREE.BufferGeometry = drawn(head).geometry;
    const original: number[] = Array.from(shown.getAttribute("position").array);
    const guides: number = countHairs(shown);
    // The vertex stands 125 mm over the eyes and the neck joint 250 mm below.
    mount.apply({
      hair: { ...crop, style: "bob", length: 376, hairline: "triangular" },
      browPair: { left: { color: "red", thickness: 3 }, right: { color: "red", density: -1 } },
    });
    assert.notEqual(drawn(head).geometry, shown);
    assert.deepEqual(mount.findings.map(({ path }): string => path), [
      "hair.length", "browPair.left.thickness", "browPair.right.density",
    ]);
    assert.match(mount.findings[0]!.reason, /shoulders/u);

    mount.apply({ hair: { ...crop, style: "bob", length: 250 } });
    assert.deepEqual(mount.findings, []);
    const bob: ArrayLike<number> = drawn(head).geometry.getAttribute("position").array;
    const box: THREE.Box3 = new THREE.Box3().setFromArray(Array.from(bob));
    // The hem hangs 250 mm under the vertex, uneven by the 4 mm of its cut.
    assert.ok(box.min.y <= -0.121 && box.min.y >= -0.129, `${box.min.y}`);
    // Long hair takes fewer hairs of the same budget.
    assert.ok(mount.profile.hair.guides > 0 && mount.profile.hair.guides < guides);

    // An M-shaped line recedes at the front corners of the box, 45 to 57 mm over
    // its middle, so a sixth of the hair over them goes. This head is so large that both
    // lines fill the budget, so the corners tell them apart and not the count.
    const corners = (): number => {
      const at: ArrayLike<number> = drawn(head).geometry.getAttribute("position").array;
      let count: number = 0;
      for (let i: number = 0; i < at.length; i += 3)
        if (at[i]! > -0.01 && Math.abs(at[i + 2]!) > 0.05 && Math.abs(at[i + 2]!) < 0.09) ++count;
      return count;
    };
    mount.apply({ hair: crop });
    const full: number = corners();
    mount.apply({ hair: { ...crop, hairline: "mShaped" } });
    assert.ok(corners() < 0.9 * full, `${corners()} of ${full}`);
    mount.apply({ hair: crop });
    assert.deepEqual(Array.from(drawn(head).geometry.getAttribute("position").array), original);
  } finally {
    mount.dispose();
    instance.dispose();
    template.dispose();
  }
});
