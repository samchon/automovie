import { AutoMovieArchetypeUnderwear } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieHumanAppearance,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
  IAutoMovieModelPart,
} from "@automovie/interface";
import {
  AutoMovieRenderPreparedModel,
  type IAutoMovieRenderModelInstance,
  type IAutoMovieRenderPreparedModel,
} from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { afterAll, beforeAll, test, vi, type MockInstance } from "vitest";

import type { IHumanLashOutcome } from "../../../internal/eyelashes/IHumanLashOutcome";
import type { IHumanIrisPaint } from "../../../internal/skin-appearance/IHumanIrisPaint";
import type { IHumanSkinPaint } from "../../../internal/skin-appearance/IHumanSkinPaint";
import { HUMAN_TEST_PEOPLE } from "../../../internal/test/people/HUMAN_TEST_PEOPLE";
import { humanTestSharedStore } from "../../../internal/test/skin-rig/humanTestSharedStore";
import { prepareHumanMasterSkin } from "../../../internal/test/skin-rig/prepareHumanMasterSkin";
import { bindHumanTube } from "../../../internal/test/skin-rig/bindHumanTube";
import type { IHumanCaptureActionScene } from "../IHumanCaptureActionScene";
import type { IHumanCaptureFigure } from "../IHumanCaptureFigure";
import type { IHumanCaptureShot } from "../IHumanCaptureShot";
import type { IHumanLashMount } from "../eyelashes/IHumanLashMount";
import type { IHumanAppearanceChoice } from "../hair/IHumanAppearanceChoice";
import type { IHumanAppearanceMount } from "../hair/IHumanAppearanceMount";
import type { IHumanAppearanceProfile } from "../hair/IHumanAppearanceProfile";
import type { IHumanSkinPainter } from "../skin-appearance/IHumanSkinPainter";
import { F_FINISHED_PARAMETERS } from "../skin-appearance/F_FINISHED_PARAMETERS";
import { prepareHumanSkinPaint } from "../skin-appearance/prepareHumanSkinPaint";
import { listHumanCaptureShots } from "../listHumanCaptureShots";
import { prepareHumanCapturePoses } from "../prepareHumanCapturePoses";
import { prepareHumanCaptureTouch } from "../prepareHumanCaptureTouch";
import type { IHumanDressedMounts } from "./IHumanDressedMounts";
import { buildHumanDressedMatrix } from "./buildHumanDressedMatrix";
import { prepareHumanUnderwearMount } from "./prepareHumanUnderwearMount";

interface IFigure {
  readonly prepared: IAutoMovieHumanPreparedSkin;
  readonly template: IAutoMovieRenderPreparedModel;
  readonly instance: IAutoMovieRenderModelInstance;
  readonly root: THREE.Group;
  readonly centre: THREE.Vector3;
  readonly size: number;
}

/** What the mounted layers received and did, in call order. */
interface IRecord {
  paint?: IHumanSkinPaint;
  choice?: IHumanAppearanceChoice;
  hair?: THREE.Mesh<THREE.BoxGeometry, THREE.MeshPhysicalMaterial>;
  /** The lash pair and representation applied. */
  lashes?: [IAutoMovieHumanAppearance["lashPair"] | undefined, "card" | "ribbon" | "tube"];
  /** The layers in mounting order. */
  readonly mounted: string[];
  /** Each per-placement update, and whether the figure was hidden during it. */
  readonly updates: [string, boolean][];
  /** Whether each refit covered what it has to. */
  readonly covered: boolean[];
  /** A garment piece to hide after each refit. */
  drop?: string;
  /** Whether the next lash updates fail. */
  stale?: boolean;
  readonly disposed: string[];
}

/** The template's colour buffers and skin material before dressing. */
interface ITemplateState {
  readonly arrays: THREE.TypedArray[];
  readonly color: THREE.Color;
  readonly roughness: number;
}

const HAIR: number = 0x3b2a20;

const PIECES: readonly string[] = ["underwear.bra", "underwear.boxerBriefs"];

const PROFILE: IHumanAppearanceProfile = {
  hair: { cuts: 0, bytes: 0, guides: 0, materials: 0 },
  brow: { margins: 0, lines: 0, hairs: 0 },
};

/** A finished person and compiler session, shared read-only across tests. */
let wearer: IAutoMovieHumanPreparedSkin;
let compiler: AutoMovieCompiler;
beforeAll((): void => {
  compiler = new AutoMovieCompiler({ shared: humanTestSharedStore.acquire() });
  wearer = prepareHumanMasterSkin(HUMAN_TEST_PEOPLE.averageWoman);
}, 900_000);
afterAll((): void => {
  try {
    compiler?.close();
  } finally {
    humanTestSharedStore.release();
  }
});

/**
 * A prepared wearer with unit linear RGB factors on its body and a single small
 * globe for its eyes, so the skin and iris painters have buffers to write.
 */
function figure(person: IAutoMovieHumanPreparedSkin): IFigure {
  const count: number = person.bodyMesh.positions.length / 3;
  const bodyMesh: IAutoMovieMesh = { ...person.bodyMesh, colors: new Array<number>(3 * count).fill(1) };
  const globe: IAutoMovieMesh = {
    positions: [0.012, 0, 0, 0, 0.012, 0, 0, 0, 0.012], indices: [0, 1, 2],
    normals: null, uvs: null, colors: [0.2, 0.1, 0.05, 1, 1, 1, 1, 1, 1], skin: null,
  };
  const parts: IAutoMovieModelPart[] = person.model.parts
    .filter(({ id }: IAutoMovieModelPart): boolean => person.eyeMeshes.every(({ name }) => name !== id))
    .map((part: IAutoMovieModelPart): IAutoMovieModelPart =>
      part.id === "body" ? { ...part, geometry: { type: "mesh", mesh: bodyMesh } } : part,
    );
  parts.push({
    id: "eye.globe", name: "eye.globe", material: "human.eye", attachedBone: "rightEye",
    transform: null, geometry: { type: "mesh", mesh: globe },
  });
  const prepared: IAutoMovieHumanPreparedSkin = {
    ...person, bodyMesh, eyeMeshes: [{ bone: "rightEye", name: "eye.globe", mesh: globe }],
    model: { ...person.model, parts },
  };
  const template: IAutoMovieRenderPreparedModel = AutoMovieRenderPreparedModel.prepare(prepared.model);
  const instance: IAutoMovieRenderModelInstance = template.instantiate();
  const root: THREE.Group = new THREE.Group();
  root.rotation.y = -Math.PI / 2;
  root.add(instance.model.object);
  root.updateMatrixWorld(true);
  const box: THREE.Box3 = new THREE.Box3().setFromObject(root);
  return {
    prepared, template, instance, root,
    centre: box.getCenter(new THREE.Vector3()),
    size: box.getSize(new THREE.Vector3()).length(),
  };
}

/** An authored person in the sports set. */
const AUTHOR: Parameters<typeof buildHumanDressedMatrix>[3] = {
  pigmentation: F_FINISHED_PARAMETERS.pigmentation,
  appearance: { ...F_FINISHED_PARAMETERS.appearance!, underwear: AutoMovieArchetypeUnderwear.SPORTS },
};

/** The person at rest and with one leg abducted, from the front. */
function shots(subject: IFigure): IHumanCaptureShot[] {
  const pose: ReturnType<typeof prepareHumanCapturePoses> =
    prepareHumanCapturePoses(subject.prepared, () => assert.fail("No touch is shown."));
  return listHumanCaptureShots([{ actions: ["neutral", "hip-abduction"].map(pose), of: ["body"], from: ["front"] }]);
}

function scene(subject: IFigure, release: () => void): IHumanCaptureFigure {
  return {
    person: "tube", prepared: subject.prepared, instance: subject.instance, root: subject.root,
    scene: new THREE.Scene().add(subject.root),
    camera: new THREE.PerspectiveCamera(35, 1, 0.05, 20),
    raster: 128, centre: subject.centre, size: subject.size,
    touch: prepareHumanCaptureTouch(HUMAN_TEST_PEOPLE.averageMan.params),
    dispose: release,
  };
}

/** The static body and its moving regions. */
function surfaces(instance: IAutoMovieRenderModelInstance): THREE.Mesh[] {
  const body: THREE.Object3D | undefined = instance.model.parts.get("body");
  assert.ok(body instanceof THREE.Mesh);
  return [body, ...body.children.filter(
    (child: THREE.Object3D): child is THREE.Mesh =>
      child instanceof THREE.Mesh && child.userData.automovieMorphRegion === true,
  )];
}

function colors(mesh: THREE.Object3D | undefined): THREE.BufferAttribute {
  assert.ok(mesh instanceof THREE.Mesh);
  const attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = mesh.geometry.getAttribute("color");
  assert.ok(attribute instanceof THREE.BufferAttribute);
  return attribute;
}

function skin(instance: IAutoMovieRenderModelInstance): THREE.MeshStandardMaterial {
  const material: unknown = (instance.model.parts.get("body") as THREE.Mesh).material;
  assert.ok(material instanceof THREE.MeshStandardMaterial);
  return material;
}

function capture(instance: IAutoMovieRenderModelInstance): ITemplateState {
  return {
    arrays: [...surfaces(instance), instance.model.parts.get("eye.globe")].map(
      (mesh: THREE.Object3D | undefined): THREE.TypedArray => colors(mesh).array,
    ),
    color: skin(instance).color.clone(),
    roughness: skin(instance).roughness,
  };
}

/** Every colour buffer and the skin material are the template's own again, and no layer remains. */
function restored(instance: IAutoMovieRenderModelInstance, before: ITemplateState): void {
  capture(instance).arrays.forEach((array: THREE.TypedArray, i: number): void => assert.equal(array, before.arrays[i]));
  assert.ok(skin(instance).color.equals(before.color));
  assert.equal(skin(instance).roughness, before.roughness);
  assert.equal(instance.model.bones.get("head")!.getObjectByName("scalp.cards"), undefined);
  for (const name of PIECES) assert.equal(instance.model.object.getObjectByName(name), undefined);
  assert.deepEqual(lashes(instance), []);
}

function lashes(instance: IAutoMovieRenderModelInstance): THREE.Object3D[] {
  return instance.model.object.children.filter((child: THREE.Object3D): boolean => child.name.startsWith("lashes."));
}

function blank(): IRecord {
  return { mounted: [], updates: [], covered: [], disposed: [] };
}

/** Every placement refits the garment, then poses the brows and lashes, all while hidden. */
function placements(count: number): [string, boolean][] {
  return Array.from({ length: count }, (): [string, boolean][] =>
    [["garment", true], ["appearance", true], ["lashes", true]]).flat();
}

/**
 * The actual skin and garment layers, recorded, with a box standing in for the
 * scalp hair and brows and an empty mesh per side for the lashes.
 */
function mounts(record: IRecord, root: THREE.Object3D): IHumanDressedMounts {
  return {
    paint: (instance: IAutoMovieRenderModelInstance, prepared: Parameters<IHumanDressedMounts["paint"]>[1]): IHumanSkinPainter => {
      record.mounted.push("paint");
      const painter: IHumanSkinPainter = prepareHumanSkinPaint(instance, prepared);
      return {
        apply(paint: IHumanSkinPaint | undefined): void {
          record.paint = paint;
          painter.apply(paint);
        },
        dispose(): void {
          record.disposed.push("paint");
          painter.dispose();
        },
      };
    },
    appearance: (
      _: Parameters<IHumanDressedMounts["appearance"]>[0],
      instance: IAutoMovieRenderModelInstance,
    ): IHumanAppearanceMount => {
      record.mounted.push("appearance");
      const hair: THREE.Mesh<THREE.BoxGeometry, THREE.MeshPhysicalMaterial> = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.02, 0.14), new THREE.MeshPhysicalMaterial({ color: HAIR }),
      );
      hair.name = "scalp.cards";
      record.hair = hair;
      return {
        apply(choice: IHumanAppearanceChoice | undefined): void {
          record.choice = choice;
          instance.model.bones.get("head")!.add(hair);
        },
        update(): void {
          record.updates.push(["appearance", !root.visible]);
        },
        profile: PROFILE,
        findings: [],
        dispose(): void {
          record.disposed.push("appearance");
          hair.removeFromParent();
          hair.geometry.dispose();
          hair.material.dispose();
        },
      };
    },
    lashes: (_: Parameters<IHumanDressedMounts["lashes"]>[0], instance: IAutoMovieRenderModelInstance): IHumanLashMount => {
      record.mounted.push("lashes");
      const drawn: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial>[] = [];
      return {
        profile: { margins: 0, rows: 0, sets: 0 },
        positions: new Float64Array(0),
        apply(
          pair: IAutoMovieHumanAppearance["lashPair"] | undefined,
          representation: "card" | "ribbon" | "tube",
        ): IHumanLashOutcome {
          record.lashes = [pair, representation];
          for (const side of ["left", "right"] as const) {
            const mesh: THREE.Mesh<THREE.BufferGeometry, THREE.MeshPhysicalMaterial> =
              new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshPhysicalMaterial());
            mesh.name = `lashes.${side}.${representation}`;
            mesh.visible = false;
            instance.model.object.add(mesh);
            drawn.push(mesh);
          }
          return { success: true, value: [] };
        },
        update(): void {
          record.updates.push(["lashes", !root.visible]);
          if (record.stale === true) throw new Error("Stale lash skin generation");
          for (const mesh of drawn) mesh.visible = true;
        },
        read: (): undefined => undefined,
        dispose(): void {
          record.disposed.push("lashes");
          for (const mesh of drawn) {
            mesh.removeFromParent();
            mesh.geometry.dispose();
            mesh.material.dispose();
          }
        },
      };
    },
    garment: (...args: Parameters<IHumanDressedMounts["garment"]>): ReturnType<IHumanDressedMounts["garment"]> => {
      record.mounted.push("garment");
      const fitted: ReturnType<IHumanDressedMounts["garment"]> = prepareHumanUnderwearMount(
        args[0],
        args[1],
        args[2],
        args[3],
        compiler,
      );
      const model: THREE.Object3D = args[1].model.object;
      return {
        update(): ReturnType<typeof fitted.update> {
          record.updates.push(["garment", !root.visible]);
          const report: ReturnType<typeof fitted.update> = fitted.update();
          record.covered.push(report.success);
          if (record.drop !== undefined) model.getObjectByName(record.drop)!.visible = false;
          return report;
        },
        dispose(): void {
          record.disposed.push("garment");
          fitted.dispose();
        },
      };
    },
  };
}

test("dressing composes pigment, hair, brows and lashes in order, keeps each layer's material and releases them before the instance", async (): Promise<void> => {
  const subject: IFigure = figure(wearer);
  const { instance, root }: IFigure = subject;
  const record: IRecord = blank();
  const before: ITemplateState = capture(instance);
  let released: boolean = false;
  let matrix: IHumanCaptureActionScene | undefined;
  const told: MockInstance<typeof console.error> = vi.spyOn(console, "error").mockImplementation((): void => {});
  try {
    matrix = buildHumanDressedMatrix(scene(subject, (): void => {
      // The dressing is released, in reverse, while the template still lives.
      assert.deepEqual(record.disposed, ["garment", "lashes", "appearance", "paint"]);
      restored(instance, before);
      released = true;
    }), shots(subject), mounts(record, root), AUTHOR);
    assert.equal(root.visible, false);
    assert.deepEqual(record.mounted, ["paint", "appearance", "lashes", "garment"]);
    assert.ok(record.choice?.hair !== undefined && record.choice.browPair !== undefined);
    // Both lids carry lashes, unposed until the first placement.
    const [pair, representation]: NonNullable<IRecord["lashes"]> = record.lashes!;
    assert.ok(pair !== undefined && pair.left.length > 0 && pair.right.length > 0);
    assert.equal(representation, "card");
    assert.deepEqual(
      lashes(instance).map((mesh: THREE.Object3D): [string, boolean] => [mesh.name, mesh.visible]),
      [["lashes.left.card", false], ["lashes.right.card", false]],
    );
    assert.deepEqual(record.updates, []);

    // Pigment sets the skin base without changing its finish.
    const paint: IHumanSkinPaint = record.paint!;
    const material: THREE.MeshStandardMaterial = skin(instance);
    assert.ok(paint.base !== null);
    assert.ok(material.vertexColors);
    assert.deepEqual([material.color.r, material.color.g, material.color.b], [...paint.base]);
    assert.equal(material.roughness, before.roughness);
    const iris: IHumanIrisPaint | undefined = paint.eyes.find((eye: IHumanIrisPaint): boolean => eye.name === "eye.globe");
    assert.ok(iris !== undefined);
    assert.deepEqual(Array.from(colors(instance.model.parts.get("eye.globe")).array), Array.from(iris.factors));

    // The figure appears only after the first refit and lash pose, with every layer's own surface.
    await matrix.seek(0);
    assert.deepEqual(record.updates, placements(1));
    assert.equal(root.visible, true);
    assert.ok(lashes(instance).every((mesh: THREE.Object3D): boolean => mesh.visible));
    assert.equal(record.hair!.parent, instance.model.bones.get("head"));
    assert.equal(record.hair!.material.color.getHex(), HAIR);
    const others: Set<THREE.Material> = new Set([material, record.hair!.material]);
    const shells: THREE.Mesh[] = PIECES.map((name: string): THREE.Mesh => {
      const piece: THREE.Object3D | undefined = instance.model.object.getObjectByName(name);
      assert.ok(piece instanceof THREE.Mesh && piece.material instanceof THREE.MeshStandardMaterial);
      // One dye covers a garment, so its material carries it and no vertex does.
      assert.ok(!others.has(piece.material) && !piece.material.vertexColors);
      assert.equal(piece.geometry.hasAttribute("color"), false);
      assert.equal(piece.material.color.getHex(), 0x124155);
      return piece;
    });
    const dyes: number[][] = shells.map((piece: THREE.Mesh): number[] => (piece.material as THREE.MeshStandardMaterial).color.toArray());
    const neutral: Float32Array = Float32Array.from(shells[1]!.geometry.getAttribute("position").array);

    // Each new pose refits the garment and poses the lashes while hidden. A
    // failed lash pose or a missing piece is named, and the person is drawn.
    assert.equal(matrix.instants![1]!.label, "hip-abduction | body | front");
    await matrix.seek(1);
    assert.deepEqual(record.updates, placements(2));
    const abducted: ArrayLike<number> = shells[1]!.geometry.getAttribute("position").array;
    assert.ok(neutral.some((value: number, i: number): boolean => Math.abs(value - abducted[i]!) > 0.01));
    told.mockClear();
    record.stale = true;
    await matrix.seek(0);
    assert.equal(root.visible, true);
    assert.ok(shells.every(({ visible }) => visible));
    assert.equal(told.mock.calls.length, 1);
    assert.match(told.mock.calls[0]!.join(" "), /lashes.*Stale lash skin generation/u);
    record.stale = undefined;
    record.drop = "underwear.boxerBriefs";
    await matrix.seek(1);
    assert.equal(root.visible, true);
    assert.deepEqual(shells.map(({ visible }) => visible), [true, false]);
    assert.equal(told.mock.calls.length, 2);
    assert.match(String(told.mock.calls[1]![0]), /opaque garment surface underwear\.boxerBriefs/u);
    record.drop = undefined;
    await matrix.seek(0);
    assert.equal(root.visible, true);
    assert.deepEqual(record.updates, placements(5));
    assert.deepEqual(shells[1]!.geometry.getAttribute("position").array, neutral);
    shells.forEach((piece: THREE.Mesh, i: number): void => assert.deepEqual((piece.material as THREE.MeshStandardMaterial).color.toArray(), dyes[i]));
    assert.ok(skin(instance).color.equals(material.color) && skin(instance).vertexColors);
    assert.deepEqual(record.covered, record.covered.map(() => true));
  } finally {
    told.mockRestore();
    try {
      matrix?.dispose();
    } finally {
      instance.dispose();
      subject.template.dispose();
    }
  }
  assert.ok(released);
});

test("an unpigmented commission inherits none of the inspection layers", (): void => {
  const subject = figure(wearer);
  const record = blank();
  let matrix: IHumanCaptureActionScene | undefined;
  try {
    matrix = buildHumanDressedMatrix(
      scene(subject, () => {}), shots(subject), mounts(record, subject.root), {},
    );
    assert.deepEqual(record.mounted, ["paint", "appearance", "lashes", "garment"]);
    assert.equal(record.paint, undefined);
    assert.equal(record.choice, undefined);
    assert.deepEqual(record.lashes, [undefined, "card"]);
  } finally {
    matrix?.dispose();
    subject.instance.dispose();
    subject.template.dispose();
  }
});

test("prepainted skin keeps its material while the garment tracks prepared vertices", async () => {
  const subject = figure(wearer);
  const record = blank();
  const before = capture(subject.instance);
  const count = subject.prepared.bodyMesh.positions.length / 3;
  const sources = Int32Array.from({ length: count }, (_, index) => index);
  let matrix: IHumanCaptureActionScene | undefined;
  try {
    matrix = buildHumanDressedMatrix(
      scene(subject, () => {}), shots(subject),
      { ...mounts(record, subject.root), textured: { sources } }, {},
    );
    assert.deepEqual(record.mounted, ["appearance", "lashes", "garment"]);
    await matrix.seek(0);
    assert.deepEqual(record.updates, placements(1));
    assert.ok(skin(subject.instance).color.equals(before.color));
    matrix.dispose();
    matrix = undefined;
    restored(subject.instance, before);
  } finally {
    matrix?.dispose();
    subject.instance.dispose();
    subject.template.dispose();
  }
});

/** The recorded layers with one stage replaced by a failing one. */
function failing(stage: "garment" | "appearance" | "lashes", record: IRecord, root: THREE.Object3D): IHumanDressedMounts {
  const layers: IHumanDressedMounts = mounts(record, root);
  if (stage === "garment")
    return {
      ...layers,
      // No wearer face lies in the trunk, band, breast or leg.
      garment: (...args: Parameters<IHumanDressedMounts["garment"]>): ReturnType<IHumanDressedMounts["garment"]> =>
        layers.garment({ ...args[0], owners: args[0].owners.map((): string => "auricle") }, args[1], args[2]),
    };
  if (stage === "appearance")
    return {
      ...layers,
      appearance: (): IHumanAppearanceMount => ({
        apply(): void { throw new RangeError("refused look"); },
        update(): void {},
        profile: PROFILE,
        findings: [],
        dispose(): void { record.disposed.push("appearance"); },
      }),
    };
  return {
    ...layers,
    lashes: (...args: Parameters<IHumanDressedMounts["lashes"]>): IHumanLashMount => ({
      ...layers.lashes(...args),
      apply(): never { throw new Error("another skin"); },
    }),
  };
}

test.each([
  ["a garment without a surface", "garment", /Missing garment surface/u, ["appearance", "lashes"], ["lashes", "appearance", "paint"]],
  ["a refused look", "appearance", /refused look/u, ["lashes"], ["appearance", "lashes", "paint"]],
  ["a lash layer that fails", "lashes", /another skin/u, ["appearance"], ["lashes", "appearance", "paint"]],
] as const)(
  "%s is left out and named, and the person is drawn with the rest",
  async (
    _: string, stage: "garment" | "appearance" | "lashes", message: RegExp,
    followed: readonly string[], disposed: readonly string[],
  ): Promise<void> => {
    // The open pelvis of this tube cannot be measured, so no garment is worn at any stage.
    const subject: IFigure = figure(bindHumanTube(false).skin);
    const { instance, root }: IFigure = subject;
    const record: IRecord = blank();
    const before: ITemplateState = capture(instance);
    const told: MockInstance<typeof console.error> = vi.spyOn(console, "error").mockImplementation((): void => {});
    let released: boolean = false;
    let matrix: IHumanCaptureActionScene | undefined;
    try {
      matrix = buildHumanDressedMatrix(
        scene(subject, (): void => { released = true; }), shots(subject), failing(stage, record, root), AUTHOR,
      );
      const reasons: string[] = told.mock.calls.map(([, error]): string => String(error));
      assert.match(reasons[0]!, message);
      assert.equal(reasons.length, stage === "garment" ? 1 : 2);
      if (stage !== "garment") assert.match(reasons[1]!, /Cannot measure the wearer/u);
      assert.equal(root.visible, false);
      await matrix.seek(0);
      assert.equal(root.visible, true);
      assert.deepEqual(record.updates, followed.map((layer) => [layer, true]));
      for (const name of PIECES) assert.equal(instance.model.object.getObjectByName(name), undefined);
      matrix.dispose();
      matrix = undefined;
      assert.deepEqual(record.disposed, disposed);
      restored(instance, before);
      assert.ok(released);
    } finally {
      told.mockRestore();
      try {
        matrix?.dispose();
      } finally {
        instance.dispose();
        subject.template.dispose();
      }
    }
  },
);

test("a wearer the garment cannot cover is drawn as it is and releases the dressing", async (): Promise<void> => {
  // A plain open tube is already refused during measurement. Use a
  // measurable rest shape and expose a pelvic ridge only after mounting.
  const subject: IFigure = figure(wearer);
  const { instance, root }: IFigure = subject;
  const record: IRecord = blank();
  const before: ITemplateState = capture(instance);
  let released: boolean = false;
  let matrix: IHumanCaptureActionScene | undefined;
  try {
    matrix = buildHumanDressedMatrix(
      scene(subject, (): void => { released = true; }), shots(subject), mounts(record, root), AUTHOR,
    );
    const body = instance.model.parts.get("body");
    assert.ok(body instanceof THREE.SkinnedMesh);
    const hip: number = wearer.restBones.find(({ bone }) => bone === "leftUpperLeg")!.worldPosition.y;
    for (const part of [body, ...body.children]) {
      if (!(part instanceof THREE.SkinnedMesh)) continue;
      const read = part.getVertexPosition.bind(part);
      part.getVertexPosition = (index: number, target: THREE.Vector3): THREE.Vector3 => {
        read(index, target);
        if (target.y > hip && target.y < hip + 0.03 && Math.abs(target.z) < 0.02 && target.x > 0)
          target.x += 0.1;
        return target;
      };
    }
    await matrix.seek(0);
    assert.deepEqual(record.covered, [false]);
    assert.equal(root.visible, true);
    assert.deepEqual(record.updates, placements(1));
    assert.ok(lashes(instance).every((mesh: THREE.Object3D): boolean => mesh.visible));
    for (const name of PIECES) assert.equal(instance.model.object.getObjectByName(name)?.visible, true);
    matrix.dispose();
    assert.equal(root.visible, false);
    assert.deepEqual(record.disposed, ["garment", "lashes", "appearance", "paint"]);
    restored(instance, before);
    assert.ok(released);
  } finally {
    try {
      matrix?.dispose();
    } finally {
      instance.dispose();
      subject.template.dispose();
    }
  }
});
