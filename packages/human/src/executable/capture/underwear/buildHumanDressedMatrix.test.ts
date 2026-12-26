import { AutoMovieArchetypeUnderwear } from "@automovie/archetypes";
import type {
  IAutoMovieGarmentStretchFit,
  IAutoMovieHumanAppearance,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMesh,
  IAutoMovieModelPart,
} from "@automovie/interface";
import {
  AutoMovieRenderPreparedModel,
  AutoMovieRenderSceneResource,
  AutoMovieRenderStrands,
  AutoMovieRenderStyle,
  type IAutoMovieRenderModelInstance,
  type IAutoMovieRenderPreparedModel,
  type IAutoMovieRenderStrandsObject,
} from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test, vi, type MockInstance } from "vitest";

import type { IHumanLashOutcome } from "../../../internal/eyelashes/IHumanLashOutcome";
import type { IHumanSkinPaint } from "../../../internal/skin-appearance/IHumanSkinPaint";
import { HUMAN_TEST_PEOPLE } from "../../../internal/test/people/HUMAN_TEST_PEOPLE";
import { bindHumanTube } from "../../../internal/test/skin-rig/bindHumanTube";
import { HUMAN_CAPTURE_CARTOON } from "../HUMAN_CAPTURE_CARTOON";
import type { IHumanCaptureActionScene } from "../IHumanCaptureActionScene";
import type { IHumanCaptureFigure } from "../IHumanCaptureFigure";
import type { IHumanCaptureShot } from "../IHumanCaptureShot";
import type { IHumanLashMount } from "../eyelashes/IHumanLashMount";
import type { IHumanAppearanceChoice } from "../hair/IHumanAppearanceChoice";
import type { IHumanAppearanceMount } from "../hair/IHumanAppearanceMount";
import type { IHumanAppearanceProfile } from "../hair/IHumanAppearanceProfile";
import { listHumanCaptureShots } from "../listHumanCaptureShots";
import { prepareHumanCapturePoses } from "../prepareHumanCapturePoses";
import { prepareHumanCaptureTouch } from "../prepareHumanCaptureTouch";
import { F_FINISHED_PARAMETERS } from "../skin-appearance/F_FINISHED_PARAMETERS";
import type { IHumanSkinPainter } from "../skin-appearance/IHumanSkinPainter";
import { prepareHumanSkinPaint } from "../skin-appearance/prepareHumanSkinPaint";
import type { IHumanDressedMounts } from "./IHumanDressedMounts";
import type { IHumanUnderwearMount } from "./IHumanUnderwearMount";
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
    touch: prepareHumanCaptureTouch(HUMAN_TEST_PEOPLE.averageMan.params), relaxed: { UpperArm: 0, UpperLeg: 0, Foot: 0 },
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

/** Two boxes in place of the garments, which cover everything at each placement. */
function wear(record: IRecord, instance: IAutoMovieRenderModelInstance): IHumanUnderwearMount {
  const pair: THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial>[] = PIECES.map((
    name: string,
  ): THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial> => {
    const mesh: THREE.Mesh<THREE.BoxGeometry, THREE.MeshStandardMaterial> =
      new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }));
    mesh.name = name;
    instance.model.object.add(mesh);
    return mesh;
  });
  return {
    update: (): IAutoMovieGarmentStretchFit.IReport => ({
      success: true,
      regions: ["chest", "pelvis"].map((name: string): IAutoMovieGarmentStretchFit.IRegion =>
        ({ name, success: true, required: 1, uncovered: 0, unresolved: 0, reason: null })),
    }),
    dispose(): void {
      record.disposed.push("garment");
      for (const mesh of pair) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}

test.each([
  ["a refused look", "appearance", /refused look/u, ["lashes"], ["appearance", "garment", "lashes", "paint"]],
  ["a lash layer that fails", "lashes", /another skin/u, ["appearance"], ["lashes", "garment", "appearance", "paint"]],
] as const)(
  "%s is left out and named, and the dressed person is drawn with the rest",
  async (
    _: string, stage: "appearance" | "lashes", message: RegExp,
    followed: readonly string[], disposed: readonly string[],
  ): Promise<void> => {
    const subject: IFigure = figure(bindHumanTube(false).skin);
    const { instance, root }: IFigure = subject;
    const record: IRecord = blank();
    const before: ITemplateState = capture(instance);
    const told: MockInstance<typeof console.error> = vi.spyOn(console, "error").mockImplementation((): void => {});
    let released: boolean = false;
    let matrix: IHumanCaptureActionScene | undefined;
    try {
      matrix = buildHumanDressedMatrix(
        scene(subject, (): void => { released = true; }), shots(subject),
        { ...failing(stage, record, root), garment: () => wear(record, instance) }, AUTHOR,
      );
      const reasons: string[] = told.mock.calls.map(([, error]): string => String(error));
      assert.equal(reasons.length, 1);
      assert.match(reasons[0]!, message);
      assert.equal(root.visible, false);
      await matrix.seek(0);
      assert.equal(root.visible, true);
      assert.deepEqual(record.updates, followed.map((layer) => [layer, true]));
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

test.each([
  ["a finished", AUTHOR, false], ["an unfinished", {}, false], ["an already painted", {}, true],
] as const)("%s person mounts each layer over the one before and gets the skin back as it was", async (
  _: string, author: typeof AUTHOR, painted: boolean,
): Promise<void> => {
  const subject: IFigure = figure(bindHumanTube(false).skin);
  const { instance, root, prepared }: IFigure = subject;
  const record: IRecord = blank();
  const before: ITemplateState = capture(instance);
  const sources: Int32Array = Int32Array.from(
    { length: prepared.bodyMesh.positions.length / 3 }, (_vertex: unknown, index: number): number => index,
  );
  const first: readonly string[] = painted ? [] : ["paint"];
  let matrix: IHumanCaptureActionScene | undefined;
  try {
    matrix = buildHumanDressedMatrix(scene(subject, (): void => {}), shots(subject), {
      ...mounts(record, root),
      garment: (): IHumanUnderwearMount => {
        record.mounted.push("garment");
        return wear(record, instance);
      },
      ...(painted && { textured: { sources } }),
    }, author);
    assert.deepEqual(record.mounted, [...first, "appearance", "lashes", "garment"]);
    assert.deepEqual(record.lashes, [author.appearance?.lashPair, "card"]);
    assert.deepEqual(record.updates, []);
    const { color, roughness }: THREE.MeshStandardMaterial = skin(instance);
    if (author.pigmentation) {
      const { base, roughness: gloss, eyes }: IHumanSkinPaint = record.paint!;
      assert.deepEqual([color.r, color.g, color.b], [...base!]);
      assert.equal(roughness, gloss);
      const { factors } = eyes.find(({ name }) => name === "eye.globe")!;
      assert.deepEqual(Array.from(colors(instance.model.parts.get("eye.globe")).array), Array.from(factors));
      assert.ok(record.choice?.hair && record.choice.browPair);
    } else {
      assert.equal(record.paint, undefined);
      assert.equal(record.choice, undefined);
      assert.ok(color.equals(before.color));
      assert.equal(roughness, before.roughness);
    }
    await matrix.seek(0);
    assert.equal(root.visible, true);
    assert.deepEqual(record.updates, [["appearance", true], ["lashes", true]]);
    assert.equal(record.hair!.material.color.getHex(), HAIR);
    matrix.dispose();
    matrix = undefined;
    assert.deepEqual(record.disposed, ["garment", "lashes", "appearance", ...first]);
    restored(instance, before);
  } finally {
    matrix?.dispose();
    instance.dispose();
    subject.template.dispose();
  }
});

test("a missing garment and a failed required finish name the wearer, pose and layer and release the other mounts", (): void => {
  const tube: IAutoMovieHumanPreparedSkin = bindHumanTube(false).skin;
  for (const [stage, required, reason] of [
    ["garment", false, /tube at neutral.*Missing garment surface/u],
    ["garment", true, /tube at neutral.*Missing garment surface/u],
    ["appearance", true, /tube at neutral.*refused look/u],
    ["lashes", true, /tube at neutral.*another skin/u],
  ] as const) {
    const subject: IFigure = figure(tube);
    const before: ITemplateState = capture(subject.instance);
    const record: IRecord = blank();
    try {
      assert.throws(() => buildHumanDressedMatrix(
        scene(subject, () => assert.fail("The caller still owns the instance.")),
        shots(subject), failing(stage, record, subject.root), AUTHOR, required,
      ), reason);
      assert.equal(subject.root.visible, false);
      restored(subject.instance, before);
      const disposed: string[] = [...record.disposed].sort((a, b) => a < b ? -1 : a > b ? 1 : 0);
      assert.deepEqual(disposed, ["appearance", "lashes", "paint"]);
    } finally {
      subject.instance.dispose();
      subject.template.dispose();
    }
  }
});

test("a dressed figure retains both a failed finish release and a failed figure release", (): void => {
  const subject: IFigure = figure(bindHumanTube(false).skin);
  const record = blank();
  const owner = new Error("The figure did not release.");
  const finish = new Error("The lash buffer did not release.");
  const source = mounts(record, subject.root);
  const matrix = buildHumanDressedMatrix(
    scene(subject, () => { throw owner; }),
    shots(subject),
    {
      ...source,
      lashes(...args) {
        const layer = source.lashes(...args);
        return {
          ...layer,
          dispose(): void {
            layer.dispose();
            throw finish;
          },
        };
      },
      garment() {
        return {
          update: () => assert.fail("Disposal needs no placement."),
          dispose: () => { record.disposed.push("garment"); },
        };
      },
    },
    AUTHOR,
  );
  function leaves(error: unknown): unknown[] {
    return error instanceof AggregateError ? error.errors.flatMap(leaves) : [error];
  }
  try {
    assert.throws(() => matrix.dispose(), (error: Error): boolean => {
      assert.deepEqual(leaves(error), [finish, owner]);
      return true;
    });
    matrix.dispose();
    assert.deepEqual(record.disposed, ["garment", "lashes", "appearance", "paint"]);
    assert.equal(subject.root.visible, false);
  } finally {
    subject.instance.dispose();
    subject.template.dispose();
  }
});

/** The same required layers through placement, inspection and release. */
interface IRequiredFinish {
  readonly subject: IFigure;
  readonly root: THREE.Group;
  readonly instance: IAutoMovieRenderModelInstance;
  readonly before: ITemplateState;
  readonly record: IRecord;
  readonly matrix: IHumanCaptureActionScene;
}

function requiredFinish(): IRequiredFinish {
  const subject: IFigure = figure(bindHumanTube(false).skin);
  const { root, instance }: IFigure = subject;
  const before: ITemplateState = capture(instance);
  const record: IRecord = blank();
  const owner: IHumanCaptureFigure = scene(subject, (): void => {});
  const matrix: IHumanCaptureActionScene = buildHumanDressedMatrix(owner, shots(subject), {
    ...mounts(record, root), garment: () => wear(record, instance),
  }, AUTHOR, true);
  return { subject, root, instance, before, record, matrix };
}

test("a required finish follows the same wearer through stale, detached and hidden attachments", async (): Promise<void> => {
  const { subject, root, instance, before, record, matrix }: IRequiredFinish = requiredFinish();
  try {
    const hair: NonNullable<IRecord["hair"]> = record.hair!;
    const head: THREE.Object3D = hair.parent!;
    await matrix.seek(0);
    assert.equal(root.visible, true);
    record.stale = true;
    await assert.rejects(matrix.seek(1), /hip-abduction.*Stale lash skin/u);
    assert.equal(root.visible, false);
    record.stale = false;
    await matrix.seek(1);
    assert.equal(root.visible, true);
    instance.model.object.add(hair);
    await assert.rejects(matrix.seek(1), /hip-abduction.*scalp.cards/u);
    assert.equal(root.visible, false);
    head.add(hair);
    await matrix.seek(1);
    hair.layers.disableAll();
    assert.throws(() => matrix.scene.onBeforeRender(
      { clippingPlanes: [] } as unknown as THREE.WebGLRenderer,
      matrix.scene, matrix.camera, hair.geometry, hair.material, root,
    ), /hip-abduction.*scalp.cards/u);
    assert.equal(root.visible, false);
    hair.layers.enable(0);
    await matrix.seek(0);
    assert.equal(root.visible, true);
    lashes(instance)[0]!.removeFromParent();
    await assert.rejects(matrix.seek(1), /hip-abduction.*lashes/u);
    assert.equal(root.visible, false);
  } finally {
    matrix.dispose();
    try {
      assert.deepEqual(record.disposed, ["garment", "lashes", "appearance", "paint"]);
      restored(instance, before);
    } finally {
      instance.dispose();
      subject.template.dispose();
    }
  }
});

test.each(["strands", "cartoon"])("a required finish checks the original and drawn %s slots", async (style: string): Promise<void> => {
  const { subject, root, instance, before, record, matrix }: IRequiredFinish = requiredFinish();
  const { scene, camera }: IHumanCaptureActionScene = matrix;
  const hair: THREE.Mesh = record.hair!;
  const source: THREE.Material = record.hair!.material;
  hair.geometry.setAttribute(AutoMovieRenderStrands.OFFSET,
    new THREE.BufferAttribute(new Float32Array(3 * hair.geometry.getAttribute("position").count), 3));
  const binding: IAutoMovieRenderStrandsObject = AutoMovieRenderStrands.bind(hair);
  const calls: string[] = [];
  let replace: boolean = false;
  const gl: THREE.WebGLRenderer = {
    clippingPlanes: [],
    resetState(): void {},
    dispose(): void {},
    shadowMap: { autoUpdate: true },
    getCurrentViewport: (out: THREE.Vector4): THREE.Vector4 => out.set(0, 0, 128, 128),
    getDrawingBufferSize: (out: THREE.Vector2): THREE.Vector2 => out.set(128, 128),
    getRenderTarget: (): null => null,
    getActiveCubeFace: (): number => 0,
    getActiveMipmapLevel: (): number => 0,
    setRenderTarget(): void {},
    getClearColor: (out: THREE.Color): THREE.Color => out,
    getClearAlpha: (): number => 1,
    setClearColor(): void {},
    render: (drawn: THREE.Object3D): void => {
      if (drawn !== scene) return;
      const slot: THREE.Mesh["material"] = hair.material;
      calls.push(Array.isArray(slot) ? "pair" : slot.visible ? "paint" : "outline");
      if (replace && calls.at(-1) !== "paint") hair.material = source;
      scene.onBeforeRender(gl, scene, camera, hair.geometry, source, root);
    },
  } as unknown as THREE.WebGLRenderer;
  if (style === "cartoon") {
    source.transparent = true;
    AutoMovieRenderStyle.bind(scene, HUMAN_CAPTURE_CARTOON);
  }
  function draw(): void {
    AutoMovieRenderStyle.draw(gl, scene, camera);
  }
  try {
    await matrix.seek(0);
    draw();
    assert.deepEqual(calls, style === "cartoon" ? ["paint", "outline"] : ["pair"]);
    assert.equal(hair.material, source);
    assert.equal(root.visible, true);
    replace = true;
    assert.throws(draw, /neutral.*scalp.cards/u);
    assert.equal(root.visible, false);
    replace = false;
    await matrix.seek(0);
    source.visible = false;
    assert.throws(draw, /neutral.*scalp.cards/u);
    assert.equal(root.visible, false);
    source.visible = true;
    await matrix.seek(0);
    draw();
    assert.equal(root.visible, true);
  } finally {
    AutoMovieRenderStyle.bind(scene, null);
    AutoMovieRenderSceneResource.releaseRenderer(gl);
    binding.dispose();
    matrix.dispose();
    try {
      restored(instance, before);
    } finally {
      instance.dispose();
      subject.template.dispose();
    }
  }
});
