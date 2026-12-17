import type {
  IAutoMovieBone,
  IAutoMovieHumanPreparedSkinEye,
  IAutoMovieHumanScalpHair,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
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

import { appendHumanContactFold } from "../../../internal/test/skin-rig/appendHumanContactFold";
import { HUMAN_APPEARANCE_LOOKS } from "./HUMAN_APPEARANCE_LOOKS";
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
const unit: IAutoMovieTransform["scale"] = { x: 1, y: 1, z: 1 };
const crop: IAutoMovieHumanScalpHair = {
  style: "crop", length: 18, curl: "I", hairline: "round", color: "brown",
};
const NEUTRAL: IAutoMoviePose = { skeleton: "rig", root: null, joints: [] };

/** The contact fold pressed shut. */
const FOLDED: IAutoMoviePose = {
  ...NEUTRAL, joints: [{ bone: "spine", flexion: 150, abduction: null, twist: null }],
};

/**
 * Two brow tents with lid ports in front of a quarter-metre cranial box, all
 * weighted to a head joint behind the eyes. The box encloses the scalp ray
 * origin, so every hairline ray meets it before the tents. Its corners are
 * binary fractions, exact in float32.
 *
 * @param revision The skin generation's current revision.
 * @param fold Whether the body also carries a contact fold below the head.
 */
function figure(revision: () => string = (): string => "figure", fold: boolean = false): IFigure {
  const positions: number[] = [];
  const indices: number[] = [];
  const coordinates: number[] = [];
  const eyeMeshes: IAutoMovieHumanPreparedSkinEye[] = [];
  const owners: string[] = ["trunk", "eye.pocket", "eyelid.eye.pocket",
    "eye.pocket.mirror", "eyelid.eye.pocket.mirror"];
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
    eyeMeshes.push({
      name: eye, bone: eye,
      mesh: { positions: [0, 0.012, 0], normals: null, uvs: null, indices: null, skin: null },
    });
    const port: number = vertex(owner + 1, 15, 6, centre);
    const loop: number[] = [
      vertex(owner, 10, 0, centre - 10), vertex(owner, 10, 4, centre),
      vertex(owner, 10, 0, centre + 10), vertex(owner, 10, -4, centre),
    ];
    for (let i: number = 0; i < loop.length; ++i)
      indices.push(loop[i]!, loop[(i + 1) % loop.length]!, port);
    for (let y: number = 13; y <= 32; ++y)
      for (let z: number = -10; z <= 10; ++z) {
        const k: number = vertex(0, 20 - Math.abs(y - 22), y, centre + z);
        if (y !== 13 && z !== -10) indices.push(k - 22, k - 1, k, k - 22, k, k - 21);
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
  const bones: IAutoMovieBone[] = [
    { bone: "hips", parent: null, constraint: null,
      rest: { translation: { x: 0, y: 0, z: 0 }, rotation: identity, scale: unit } },
    { bone: "head", parent: "hips", constraint: null,
      rest: { translation: { x: -0.125, y: -0.0625, z: 0 }, rotation: identity, scale: unit } },
  ];
  if (fold) appendHumanContactFold(bodyMesh, coordinates, bones);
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
    skeleton: { id: "rig", bones },
  };
  const skin: ISkin = {
    get revision(): string { return revision(); },
    bodyMesh, coordinates: Float64Array.from(coordinates), owners, eyeMeshes, restBones,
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

/**
 * Largest distance from a card's root to the same barycentric point of the
 * cranial triangle it lies on, skinned on the CPU by Three.
 */
function misregistration(figure: IFigure, hair: THREE.Mesh): number {
  const positions: number[] = figure.skin.bodyMesh.positions;
  const corners: THREE.BufferAttribute | THREE.InterleavedBufferAttribute =
    hair.geometry.getAttribute("position");
  let worst: number = 0;
  for (let i: number = 0; i < corners.count; i += 4) {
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
    mount.apply({ hair: crop }, "cards");
    const mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial> = drawn(head);
    assert.equal(mesh.name, "scalp.cards");
    // Float32 corners near a quarter metre round below 0.1 micrometre.
    assert.ok(misregistration(subject, mesh) < 1e-6);
    turn(subject, -0.4, -0.9, 0.5);
    assert.ok(misregistration(subject, mesh) < 1e-6);

    const cards: THREE.BufferGeometry = mesh.geometry;
    const brown: THREE.MeshPhysicalMaterial = mesh.material;
    const snapshot: number[] = Array.from(cards.getAttribute("position").array);
    mount.apply({ hair: { ...crop, color: "red" } }, "cards");
    const red: THREE.MeshPhysicalMaterial = mesh.material;
    assert.equal(mesh.geometry, cards);
    assert.notEqual(red, brown);
    assert.ok(brown.map !== null);
    assert.equal(red.map, brown.map);
    mount.apply({ hair: crop }, "direct");
    const direct: THREE.BufferGeometry = mesh.geometry;
    const ribbon: THREE.MeshPhysicalMaterial = mesh.material;
    assert.notEqual(direct, cards);
    assert.equal(ribbon.map, null);
    // One 288 by 256 RGBA8 atlas serves every masked dye.
    assert.deepEqual({ ...mount.profile.hair }, {
      cuts: 1, buffers: 2, bytes: 224140 + 1959624, guides: 1601,
      atlasBytes: 294912, coverageBuilds: 1, materials: 3,
    });
    mount.apply(undefined, "cards");
    assert.equal(head.children.length, 0);
    assert.equal(mount.profile.hair.guides, 0);
    mount.apply({ hair: crop }, "cards");
    assert.equal(drawn(head), mesh);
    assert.equal(mesh.geometry, cards);
    assert.equal(mesh.material, brown);

    let released: number = 0;
    function count(): void { ++released; }
    cards.addEventListener("dispose", count);
    direct.addEventListener("dispose", count);
    brown.map.addEventListener("dispose", count);
    for (const material of [brown, red, ribbon]) material.addEventListener("dispose", count);
    // A new cut samples its own guides. Showing it releases the replaced cut.
    mount.apply({ hair: { ...crop, style: "short" } }, "cards");
    assert.equal(released, 2);
    assert.equal(mount.profile.hair.cuts, 2);
    assert.equal(mount.profile.hair.guides, 1601);
    assert.equal(mount.profile.hair.bytes, 224140);
    mount.apply({ hair: crop }, "cards");
    assert.deepEqual(Array.from(mesh.geometry.getAttribute("position").array), snapshot);
    mount.dispose();
    mount.dispose();
    assert.equal(head.children.length, 0);
    assert.equal(released, 6);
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
    const hair: IAutoMovieHumanScalpHair = { ...crop };
    const browPair: NonNullable<IHumanAppearanceChoice["browPair"]> = {
      left: { color: "brown" }, right: { color: "brown" },
    };
    mount.apply({ hair, browPair }, "cards");
    const color: THREE.BufferAttribute = body.geometry.getAttribute("color") as THREE.BufferAttribute;
    const version: number = color.version;
    const mesh: THREE.Mesh = drawn(head);
    const original: THREE.Material | THREE.Material[] = mesh.material;
    checks = 0;
    hair.color = "red";
    mount.apply({ hair, browPair }, "cards");
    mount.apply({ hair, browPair }, "direct");
    assert.equal(checks, 2);
    assert.equal(color.version, version);
    assert.notEqual(mesh.material, original);
    assert.equal(mesh.name, "scalp.direct");
    const geometry: THREE.BufferGeometry = mesh.geometry;
    browPair.left.color = "red";
    mount.apply({ hair, browPair }, "direct");
    assert.ok(color.version > version);
    assert.equal(mesh.geometry, geometry);
    assert.equal(mount.profile.hair.cuts, 1);
    assert.equal(mount.profile.hair.buffers, 2);
    assert.deepEqual({ ...mount.profile.brow }, { margins: 1, ridges: 2, fields: 2, masks: 2 });
    browPair.right.density = 0.5;
    browPair.left.thickness = 1.2;
    mount.apply({ hair, browPair }, "direct");
    assert.deepEqual({ ...mount.profile.brow }, { margins: 1, ridges: 2, fields: 3, masks: 4 });
  } finally {
    mount.dispose();
    instance.dispose();
    template.dispose();
  }
});

test("an appearance edit is refused or applied whole, by one mount per live instance", (): void => {
  let revision: string = "figure";
  const { skin, template, instance, head, body }: IFigure = figure((): string => revision);
  try {
    const mount: IHumanAppearanceMount = prepareHumanAppearanceMount(skin, instance);
    assert.throws((): IHumanAppearanceMount => prepareHumanAppearanceMount(skin, instance), /already carries/u);
    const colors: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = body.geometry.getAttribute("color");
    assert.ok(colors instanceof THREE.BufferAttribute);
    const original: THREE.TypedArray = colors.array;
    assert.throws((): void => mount.apply({
      hair: { style: "bob", length: 1600, curl: "VI", hairline: "triangular", color: "red" },
      browPair: { left: { color: "red", thickness: 3 }, right: { color: "red", density: NaN } },
    }, "cards"), (error: unknown): boolean => {
      assert.ok(error instanceof AggregateError);
      assert.deepEqual(error.errors.map((item: Error): string => item.message), [
        "hair.length 1600 mm is outside the 0 to 1500 mm contract.",
        "hair.curl VI has no sourced curve below 1.2 cm.",
        "hair.hairline triangular has no measured boundary.",
        "browPair.left.thickness 3 is outside 0.3 to 2.",
        "browPair.right.density NaN is outside 0 to 1.",
      ]);
      return true;
    });
    assert.equal(mount.profile.hair.cuts, 0);
    assert.deepEqual({ ...mount.profile.brow }, { margins: 0, ridges: 0, fields: 0, masks: 0 });
    assert.equal(head.children.length, 0);
    assert.equal(colors.array, original);

    // A mannequin surface without colour factors refuses visible brows.
    // The new cut is staged but neither it nor any paint is shown.
    mount.apply({ hair: crop }, "cards");
    const shown: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial> = drawn(head);
    const geometry: THREE.BufferGeometry = shown.geometry;
    const skinSurface: THREE.Material | THREE.Material[] = body.material;
    assert.ok(skinSurface instanceof THREE.MeshStandardMaterial);
    skinSurface.vertexColors = false;
    const look: IHumanAppearanceChoice = HUMAN_APPEARANCE_LOOKS.find(
      (entry: (typeof HUMAN_APPEARANCE_LOOKS)[number]): boolean => entry.name === "black short",
    )!.choice;
    assert.throws((): void => mount.apply(look, "cards"), /linear RGB/u);
    assert.equal(drawn(head), shown);
    assert.equal(shown.geometry, geometry);
    assert.equal(colors.array, original);
    assert.equal(mount.profile.hair.cuts, 2);
    skinSurface.vertexColors = true;
    mount.apply(look, "cards");
    assert.equal(mount.profile.hair.cuts, 2);
    assert.notEqual(shown.geometry, geometry);
    assert.notEqual(colors.array, original);
    assert.deepEqual({ ...mount.profile.brow }, { margins: 1, ridges: 2, fields: 2, masks: 2 });

    mount.dispose();
    assert.equal(colors.array, original);
    assert.equal(head.children.length, 0);
    assert.throws((): void => mount.apply(undefined, "cards"), /disposed/u);
    const next: IHumanAppearanceMount = prepareHumanAppearanceMount(skin, instance);
    try {
      next.apply({ hair: crop }, "direct");
      revision = "edited";
      assert.throws((): void => next.apply({ hair: crop }, "direct"), /Retired/u);
      revision = "figure";
      next.apply({ hair: crop }, "cards");
      instance.applyShape({ restTransforms: {
        head: { translation: { x: -0.125, y: -0.05, z: 0 }, rotation: identity, scale: unit },
      } });
      assert.throws((): void => next.apply({ hair: crop }, "cards"), /rest shape/u);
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
      mount.apply({ hair: crop }, "cards");
      const shown: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial> = drawn(head);
      const corners: number[] = Array.from(shown.geometry.getAttribute("position").array);
      instance.applyPose(NEUTRAL);
      mount.apply({ hair: crop }, "cards");
      assert.equal(drawn(head), shown);
      assert.deepEqual(Array.from(shown.geometry.getAttribute("position").array), corners);
      const raised: number[] = skin.bodyMesh.positions.map(
        (value: number, index: number): number => index % 3 === 1 ? value + 0.001 : value,
      );
      instance.applyShape({ positions: new Map([["body", raised]]) });
      assert.throws((): void => mount.apply({ hair: crop }, "cards"), /rest shape/u);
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
    mount.apply({ hair: crop }, "cards");
    const mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial> = drawn(head);
    const geometry: THREE.BufferGeometry = mesh.geometry;
    const indices: number[] = Array.from(geometry.index!.array);
    /** First corner of each drawn card, its guide's identity. */
    function guides(): number[] {
      const count: number = Math.min(geometry.index!.count, geometry.drawRange.count);
      return Array.from(geometry.index!.array).slice(0, count)
        .filter((_: number, i: number): boolean => i % 6 === 0).map((corner: number): number => corner / 4);
    }
    const plain: THREE.Vector3[] = [0, 1].map((i: number): THREE.Vector3 =>
      mesh.getVertexPosition(i, new THREE.Vector3()));

    // Within the near distance nothing is added to the buffers.
    mount.apply({ hair: crop }, "cards", 1);
    assert.equal(geometry.morphAttributes.position, undefined);
    assert.deepEqual(Array.from(geometry.index!.array), indices);
    mount.apply({ hair: crop }, "cards", 5);
    const far: number[] = guides();
    assert.equal(far.length, 800);
    mount.apply({ hair: crop }, "cards", 3);
    const middle: number[] = guides();
    assert.equal(middle.length, 1200);
    assert.deepEqual(middle.slice(0, 800), far);
    mount.apply({ hair: crop }, "cards", 5);
    const wide: THREE.Vector3[] = [0, 1].map((i: number): THREE.Vector3 =>
      mesh.getVertexPosition(i, new THREE.Vector3()));
    // Two root corners move apart to twice the width about a fixed root.
    // Float32 corners near a quarter metre round below 0.1 micrometre.
    assert.ok(Math.abs(wide[0]!.distanceTo(wide[1]!) - 2 * plain[0]!.distanceTo(plain[1]!)) < 1e-6);
    assert.ok(wide[0]!.add(wide[1]!).distanceTo(plain[0]!.clone().add(plain[1]!)) < 1e-6);
    // Three float32 per corner of 1,601 cards join the resident bytes.
    assert.equal(mount.profile.hair.bytes, 224140 + 1601 * 4 * 12);

    // A dye keeps the distance, and a new buffer takes it at once.
    mount.apply({ hair: { ...crop, color: "red" } }, "cards", 5);
    assert.deepEqual(guides(), far);
    mount.apply({ hair: crop }, "direct", 5);
    assert.equal(mesh.geometry.drawRange.count, 800 * 36);
    mount.apply({ hair: crop }, "cards");
    assert.equal(mesh.geometry, geometry);
    assert.deepEqual(guides().sort((a: number, b: number): number => a - b),
      Array.from({ length: 1601 }, (_: unknown, i: number): number => i));
    assert.ok(mesh.getVertexPosition(0, new THREE.Vector3()).equals(plain[0]!));
    assert.equal(mount.profile.hair.cuts, 1);
    assert.throws((): void => mount.apply({ hair: crop }, "cards", NaN), /camera distance/u);
  } finally {
    mount.dispose();
    instance.dispose();
    template.dispose();
  }
});

test("draped cuts and shaped hairlines replace the shown crop, and one past the shoulders leaves it", (): void => {
  const { skin, template, instance, head }: IFigure = figure();
  const mount: IHumanAppearanceMount = prepareHumanAppearanceMount(skin, instance);
  try {
    mount.apply({ hair: crop }, "cards");
    const shown: THREE.BufferGeometry = drawn(head).geometry;
    const original: number[] = Array.from(shown.getAttribute("position").array);
    // The vertex stands 125 mm over the eyes and the neck joint 250 mm below.
    assert.throws((): void => mount.apply({ hair: { ...crop, style: "bob", length: 376 } }, "cards"), /shoulders/u);
    assert.equal(drawn(head).geometry, shown);

    mount.apply({ hair: { ...crop, style: "bob", length: 250 } }, "cards");
    const bob: ArrayLike<number> = drawn(head).geometry.getAttribute("position").array;
    const box: THREE.Box3 = new THREE.Box3().setFromArray(Array.from(bob));
    // The hem hangs 250 mm under the vertex. A card's half width of 9 mm may
    // tilt below it.
    assert.ok(box.min.y <= -0.125 + 1e-6 && box.min.y >= -0.134 - 1e-6);
    assert.equal(mount.profile.hair.guides, 1601);

    mount.apply({ hair: { ...crop, hairline: "mShaped" } }, "cards");
    const receded: number[] = Array.from(drawn(head).geometry.getAttribute("position").array);
    assert.equal(receded.length, original.length);
    assert.notDeepEqual(receded, original);
    mount.apply({ hair: crop }, "cards");
    assert.deepEqual(Array.from(drawn(head).geometry.getAttribute("position").array), original);
  } finally {
    mount.dispose();
    instance.dispose();
    template.dispose();
  }
});
