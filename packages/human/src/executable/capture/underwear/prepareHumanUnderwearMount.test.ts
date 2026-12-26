import { AutoMovieArchetypeUnderwear } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryMeshCrossingQuery as Crossing } from "@automovie/geometry";
import type {
  IAutoMovieGarmentStretchFit,
  IAutoMovieHumanAppearance,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanUnderwear,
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
import { afterAll, beforeAll, describe, it, test, vi, type MockInstance } from "vitest";

import type { IHumanLashOutcome } from "../../../internal/eyelashes/IHumanLashOutcome";
import type { IHumanIrisPaint } from "../../../internal/skin-appearance/IHumanIrisPaint";
import type { IHumanSkinPaint } from "../../../internal/skin-appearance/IHumanSkinPaint";
import { HUMAN_TEST_PEOPLE } from "../../../internal/test/people/HUMAN_TEST_PEOPLE";
import { bindHumanTube } from "../../../internal/test/skin-rig/bindHumanTube";
import { createHumanCaptureTubeFigure } from "../../../internal/test/skin-rig/createHumanCaptureTubeFigure";
import { createHumanTubeConstruction } from "../../../internal/test/skin-rig/createHumanTubeConstruction";
import { humanTestSharedStore } from "../../../internal/test/skin-rig/humanTestSharedStore";
import { prepareHumanMasterSkin } from "../../../internal/test/skin-rig/prepareHumanMasterSkin";
import { AutoMovieHumanPreparedSkin } from "../../../skeleton/skin/AutoMovieHumanPreparedSkin";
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
import { buildHumanUnderwearMatrix } from "./buildHumanUnderwearMatrix";
import { describeHumanGarmentCoverage } from "./describeHumanGarmentCoverage";
import { mountHumanDressingFit } from "./mountHumanDressingFit";
import { prepareHumanUnderwearMount } from "./prepareHumanUnderwearMount";

const CHOICE = { bottom: "boxerBriefs", top: "bra", color: "#124155" } as const;
const RECOLORED: IAutoMovieHumanUnderwear = { top: "bra", bottom: "boxerBriefs", color: "#145c78" };
const HAIR: number = 0x3b2a20;
const PIECES: readonly string[] = ["underwear.bra", "underwear.boxerBriefs"];
const PROFILE: IHumanAppearanceProfile = {
  hair: { cuts: 0, bytes: 0, guides: 0, materials: 0 },
  brow: { margins: 0, lines: 0, hairs: 0 },
};
const AUTHOR: Parameters<typeof buildHumanDressedMatrix>[3] = {
  pigmentation: F_FINISHED_PARAMETERS.pigmentation,
  appearance: { ...F_FINISHED_PARAMETERS.appearance!, underwear: AutoMovieArchetypeUnderwear.SPORTS },
};

interface IFigure {
  readonly prepared: IAutoMovieHumanPreparedSkin;
  readonly template: IAutoMovieRenderPreparedModel;
  readonly instance: IAutoMovieRenderModelInstance;
  readonly root: THREE.Group;
  readonly centre: THREE.Vector3;
  readonly size: number;
}

interface IRecord {
  paint?: IHumanSkinPaint;
  choice?: IHumanAppearanceChoice;
  hair?: THREE.Mesh<THREE.BoxGeometry, THREE.MeshPhysicalMaterial>;
  lashes?: [IAutoMovieHumanAppearance["lashPair"] | undefined, "card" | "ribbon" | "tube"];
  readonly mounted: string[];
  readonly updates: [string, boolean][];
  readonly covered: boolean[];
  drop?: string;
  stale?: boolean;
  readonly disposed: string[];
}

interface ITemplateState {
  readonly arrays: THREE.TypedArray[];
  readonly color: THREE.Color;
  readonly roughness: number;
}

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

function dressedShots(subject: IFigure): IHumanCaptureShot[] {
  const pose: ReturnType<typeof prepareHumanCapturePoses> =
    prepareHumanCapturePoses(subject.prepared, () => assert.fail("No touch is shown."));
  return listHumanCaptureShots([{ actions: ["neutral", "hip-abduction"].map(pose), of: ["body"], from: ["front"] }]);
}

function dressedScene(subject: IFigure, release: () => void): IHumanCaptureFigure {
  return {
    person: "tube", prepared: subject.prepared, instance: subject.instance, root: subject.root,
    scene: new THREE.Scene().add(subject.root),
    camera: new THREE.PerspectiveCamera(35, 1, 0.05, 20),
    raster: 128, centre: subject.centre, size: subject.size,
    touch: prepareHumanCaptureTouch(HUMAN_TEST_PEOPLE.averageMan.params),
    dispose: release,
  };
}

function surfaces(instance: IAutoMovieRenderModelInstance): THREE.Mesh[] {
  const body: THREE.Object3D | undefined = instance.model.parts.get("body");
  assert.ok(body instanceof THREE.Mesh);
  return [body, ...body.children.filter(
    (child: THREE.Object3D): child is THREE.Mesh =>
      child instanceof THREE.Mesh && child.userData.automovieMorphRegion === true,
  )];
}

/** Compare failed drawn poses to the measured skin without updating the fit again. */
function failedPose(
  skin: IAutoMovieHumanPreparedSkin, instance: IAutoMovieRenderModelInstance, pose: string,
): string {
  const rest = skin.bodyMesh.positions;
  const seen = new Uint8Array(rest.length / 3);
  const xyz = new THREE.Vector3();
  let changed = 0;
  let rounded = 0;
  let largest = 0;
  let first: { row: number; axis: number; rest: number; draw: number } | undefined;
  for (const mesh of surfaces(instance)) {
    const source: Int32Array | undefined = mesh.geometry.userData.automovieSourceVertices;
    for (let i = 0; i < mesh.geometry.getAttribute("position").count; ++i) {
      const row = source?.[i] ?? i;
      if (seen[row]) continue;
      seen[row] = 1;
      mesh.getVertexPosition(i, xyz);
      for (let axis = 0; axis < 3; ++axis) {
        const draw = xyz.getComponent(axis);
        const expected = rest[3 * row + axis]!;
        if (draw === expected) continue;
        ++changed;
        if (Math.fround(draw) !== Math.fround(expected)) ++rounded;
        first ??= { row, axis, rest: expected, draw };
        largest = Math.max(largest, Math.abs(draw - expected));
      }
    }
  }
  return JSON.stringify({ pose, changed, rounded, largest, first });
}

/** Independent triangle-pair witness on the submitted draw, distinct from edge counts. */
function drawCrossings(model: THREE.Object3D): string {
  return JSON.stringify(PIECES.map((name) => {
    const layer = model.getObjectByName(name);
    assert.ok(layer instanceof THREE.Mesh);
    const positions: Float32Array = layer.geometry.getAttribute("position").array;
    const indices: number[] = Array.from(layer.geometry.index!.array);
    const { crossings } = Crossing.prepareSelf({ positions, indices, uvs: null, normals: null, skin: null })(positions);
    const pair = crossings.find(({ coplanar }) => !coplanar);
    const corners = (triangle: number) => indices.slice(3 * triangle, 3 * triangle + 3)
      .map((row) => [row, ...positions.subarray(3 * row, 3 * row + 3)]);
    return { name, pairs: crossings.length, pair,
      ...(pair && { vertices: [corners(pair.triangle), corners(pair.other)] }),
    };
  }));
}

function colors(mesh: THREE.Object3D | undefined): THREE.BufferAttribute {
  assert.ok(mesh instanceof THREE.Mesh);
  const attribute: THREE.BufferAttribute | THREE.InterleavedBufferAttribute = mesh.geometry.getAttribute("color");
  assert.ok(attribute instanceof THREE.BufferAttribute);
  return attribute;
}

function skinMaterial(instance: IAutoMovieRenderModelInstance): THREE.MeshStandardMaterial {
  const material: unknown = (instance.model.parts.get("body") as THREE.Mesh).material;
  assert.ok(material instanceof THREE.MeshStandardMaterial);
  return material;
}

function capture(instance: IAutoMovieRenderModelInstance): ITemplateState {
  return {
    arrays: [...surfaces(instance), instance.model.parts.get("eye.globe")].map(
      (mesh: THREE.Object3D | undefined): THREE.TypedArray => colors(mesh).array,
    ),
    color: skinMaterial(instance).color.clone(),
    roughness: skinMaterial(instance).roughness,
  };
}

function lashes(instance: IAutoMovieRenderModelInstance): THREE.Object3D[] {
  return instance.model.object.children.filter((child: THREE.Object3D): boolean => child.name.startsWith("lashes."));
}

function restored(instance: IAutoMovieRenderModelInstance, before: ITemplateState): void {
  capture(instance).arrays.forEach((array: THREE.TypedArray, i: number): void => assert.equal(array, before.arrays[i]));
  assert.ok(skinMaterial(instance).color.equals(before.color));
  assert.equal(skinMaterial(instance).roughness, before.roughness);
  assert.equal(instance.model.bones.get("head")!.getObjectByName("scalp.cards"), undefined);
  for (const name of PIECES) assert.equal(instance.model.object.getObjectByName(name), undefined);
  assert.deepEqual(lashes(instance), []);
}

function blank(): IRecord {
  return { mounted: [], updates: [], covered: [], disposed: [] };
}

function placements(count: number): [string, boolean][] {
  return Array.from({ length: count }, (): [string, boolean][] =>
    [["garment", true], ["appearance", true], ["lashes", true]]).flat();
}

function timeOf({ instants }: IHumanCaptureActionScene, label: string): number {
  const found = instants!.find((instant) => instant.label === label);
  assert.ok(found, label);
  return found.seconds;
}

function garmentShots(
  subject: IHumanCaptureFigure,
  poses: readonly string[],
): ReturnType<typeof listHumanCaptureShots> {
  const pose: ReturnType<typeof prepareHumanCapturePoses> = prepareHumanCapturePoses(subject.prepared, subject.touch);
  return listHumanCaptureShots(["front", "back"].map((view) => ({ actions: poses.map(pose), of: ["body"], from: [view] })));
}

// Co-locate matching physical averageWoman sports-set placements in one
// test-owned compiler session so immutable `human.layers` placement runs once
// while each suite builds its own fit/update closures and display colours.
describe("averageWoman sports set", (): void => {
  const sessionReleases: (() => void)[] = [];
  let wearer: IAutoMovieHumanPreparedSkin;
  let compiler: AutoMovieCompiler;

  beforeAll((): void => {
    const shared = humanTestSharedStore.acquire();
    sessionReleases.push(() => humanTestSharedStore.release());
    compiler = new AutoMovieCompiler({ shared });
    sessionReleases.push(() => compiler.close());
    wearer = prepareHumanMasterSkin(HUMAN_TEST_PEOPLE.averageWoman);
  }, 900_000);

  afterAll((): void => {
    let firstError: unknown;
    let hasError: boolean = false;
    for (const release of sessionReleases.reverse()) {
      try {
        release();
      } catch (error) {
        if (!hasError) {
          firstError = error;
          hasError = true;
        }
      }
    }
    if (hasError) throw firstError;
  });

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

  describe("prepareHumanUnderwearMount", (): void => {
    const releases: (() => void)[] = [];
    let instance: IAutoMovieRenderModelInstance;
    let mount: IHumanUnderwearMount;
    let top: THREE.Mesh<THREE.BufferGeometry>;
    let bottom: THREE.Mesh<THREE.BufferGeometry>;
    /** How far the drawn copy of one skin vertex lies from its original. */
    let shift: number = 0;
    /** How far one vertex on the front of the pelvis is pulled out. */
    let pull: number = 0;

    // One body carries the fitted set through every case that leaves it whole.
    beforeAll((): void => {
      const template = AutoMovieRenderPreparedModel.prepare(wearer.model);
      releases.push(() => template.dispose());
      instance = template.instantiate();
      releases.push(() => instance.dispose());
      const body: THREE.Object3D | undefined = instance.model.parts.get("body");
      assert.ok(body instanceof THREE.SkinnedMesh);
      // The foremost point beside the midline just above the hip joints.
      const hip: number = wearer.restBones.find(({ bone }) => bone === "leftUpperLeg")!.worldPosition.y;
      const pelvis: THREE.Vector3 = new THREE.Vector3(-Infinity, 0, 0);
      const point: THREE.Vector3 = new THREE.Vector3();
      for (const part of [body, ...body.children]) {
        if (!(part instanceof THREE.SkinnedMesh)) continue;
        const read = part.getVertexPosition.bind(part);
        for (let i: number = 0; i < part.geometry.getAttribute("position").count; ++i) {
          read(i, point);
          if (point.y > hip && point.y < hip + 0.03 && Math.abs(point.z) < 0.02 && point.x > pelvis.x)
            pelvis.copy(point);
        }
        part.getVertexPosition = (index: number, target: THREE.Vector3): THREE.Vector3 => {
          read(index, target);
          if (target.distanceTo(pelvis) < 1e-6) target.x += pull;
          return target;
        };
      }
      assert.ok(pelvis.x > 0);
      const source: Int32Array | undefined = body.geometry.userData.automovieSourceVertices;
      const copy: THREE.SkinnedMesh = new THREE.SkinnedMesh();
      copy.userData.automovieMorphRegion = true;
      copy.geometry.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0], 3));
      copy.geometry.userData.automovieSourceVertices = new Int32Array([source?.[0] ?? 0]);
      copy.getVertexPosition = (_index: number, target: THREE.Vector3): THREE.Vector3 => {
        body.getVertexPosition(0, target);
        target.x += shift;
        return target;
      };
      body.add(copy);
      mount = prepareHumanUnderwearMount(wearer, instance, CHOICE, undefined, compiler);
      releases.push(() => mount.dispose());
      const model: THREE.Object3D = instance.model.object;
      model.updateMatrixWorld(true);
      const bra: THREE.Object3D | undefined = model.getObjectByName("underwear.bra");
      const briefs: THREE.Object3D | undefined = model.getObjectByName("underwear.boxerBriefs");
      assert.ok(bra instanceof THREE.Mesh && briefs instanceof THREE.Mesh);
      [top, bottom] = [bra, briefs];
      assert.ok(!top.visible && !bottom.visible);
    }, 900_000);
    afterAll((): void => {
      let firstError: unknown;
      let hasError: boolean = false;
      for (const release of releases.reverse()) {
        try {
          release();
        } catch (error) {
          if (!hasError) {
            firstError = error;
            hasError = true;
          }
        }
      }
      if (hasError) throw firstError;
    });

    function shown(): void {
      const report: IAutoMovieGarmentStretchFit.IReport = mount.update();
      assert.ok(report.success, report.success ? undefined :
        describeHumanGarmentCoverage(report) + " " + failedPose(wearer, instance, "rest"));
      assert.ok(top.visible && bottom.visible);
    }

    function hidden(reason: RegExp): void {
      assert.throws(() => mount.update(), reason);
      assert.ok(!top.visible && !bottom.visible);
    }

    it("needs a drawn seam copy to agree with its original even outside both panels", (): void => {
      shown();
      shift = 0.001;
      hidden(/Divergent garment skin copies/u);
      shift = 0;
      shown();
    });

    it("draws both layers over an uncovered pelvis and names its area", (): void => {
      assert.ok(top.geometry.index!.count && bottom.geometry.index!.count);
      pull = 0.1;
      const report: IAutoMovieGarmentStretchFit.IReport = mount.update();
      assert.ok(top.visible && bottom.visible && !report.success);
      const pelvis = report.regions.find(({ name }) => name === "pelvis");
      assert.ok(pelvis && !pelvis.success && pelvis.uncovered > 0);
      assert.ok(describeHumanGarmentCoverage(report).includes(`pelvis: ${pelvis.uncovered.toPrecision(6)} uncovered`));
      pull = 0;
      shown();
    });

    it("hides both layers until a changed triangle or a replaced draw buffer is repaired", (): void => {
      const index: THREE.BufferAttribute = bottom.geometry.index!;
      const first: number = index.getX(0);
      index.setX(0, index.getX(1));
      hidden(/Changed garment triangle/u);
      index.setX(0, first);
      const positions = top.geometry.getAttribute("position");
      assert.ok(positions instanceof THREE.BufferAttribute);
      const { array } = positions;
      positions.array = array.slice();
      hidden(/Invalid garment draw binding/u);
      positions.array = array;
      shown();
    });

    it("refuses a set without a colour", (): void => {
      refuse(wearer, { ...CHOICE, color: "red" }, /Cannot resolve the fitted sports set: .*color/u, compiler);
    });

    it("hides both layers once the rest shape they were fitted to has changed", (): void => {
      shown();
      instance.applyShape({ positions: new Map([["body", wearer.bodyMesh.positions]]) });
      assert.ok(instance.shapeRevision > 0);
      hidden(/Changed garment rest shape/u);
    });
  });

  describe("buildHumanDressedMatrix", (): void => {
    test("dressing composes pigment, hair, brows and lashes in order, keeps each layer's material and releases them before the instance", async (): Promise<void> => {
      const subject: IFigure = figure(wearer);
      const { instance, root }: IFigure = subject;
      const record: IRecord = blank();
      const before: ITemplateState = capture(instance);
      let released: boolean = false;
      let matrix: IHumanCaptureActionScene | undefined;
      const told: MockInstance<typeof console.error> = vi.spyOn(console, "error").mockImplementation((): void => {});
      try {
        matrix = buildHumanDressedMatrix(dressedScene(subject, (): void => {
          // The dressing is released, in reverse, while the template still lives.
          assert.deepEqual(record.disposed, ["garment", "lashes", "appearance", "paint"]);
          restored(instance, before);
          released = true;
        }), dressedShots(subject), mounts(record, root), AUTHOR);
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

        // Pigment sets the skin base, and the authored skin oiliness sets its finish.
        const paint: IHumanSkinPaint = record.paint!;
        const material: THREE.MeshStandardMaterial = skinMaterial(instance);
        assert.ok(paint.base !== null);
        assert.ok(paint.roughness !== null);
        assert.ok(material.vertexColors);
        assert.deepEqual([material.color.r, material.color.g, material.color.b], [...paint.base]);
        assert.equal(material.roughness, paint.roughness);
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
        assert.equal(told.mock.calls.length, 1, told.mock.calls.length === 1 ? undefined :
          told.mock.calls.map((call) => call.join(" ")).join("\n") + " " + failedPose(wearer, instance, "neutral"));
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
        assert.ok(skinMaterial(instance).color.equals(material.color) && skinMaterial(instance).vertexColors);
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
          dressedScene(subject, () => {}), dressedShots(subject), mounts(record, subject.root), {},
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

    test("prepainted skin keeps its material while the garment tracks prepared vertices", async (): Promise<void> => {
      const subject = figure(wearer);
      const record = blank();
      const before = capture(subject.instance);
      const count = subject.prepared.bodyMesh.positions.length / 3;
      const sources = Int32Array.from({ length: count }, (_, index) => index);
      let matrix: IHumanCaptureActionScene | undefined;
      try {
        matrix = buildHumanDressedMatrix(
          dressedScene(subject, () => {}), dressedShots(subject),
          { ...mounts(record, subject.root), textured: { sources } }, {},
        );
        assert.deepEqual(record.mounted, ["appearance", "lashes", "garment"]);
        await matrix.seek(0);
        assert.deepEqual(record.updates, placements(1));
        assert.ok(skinMaterial(subject.instance).color.equals(before.color));
        matrix.dispose();
        matrix = undefined;
        restored(subject.instance, before);
      } finally {
        matrix?.dispose();
        subject.instance.dispose();
        subject.template.dispose();
      }
    });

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
          dressedScene(subject, (): void => { released = true; }), dressedShots(subject), mounts(record, root), AUTHOR,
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
  });

  describe("buildHumanUnderwearMatrix", (): void => {
    test("the sports set follows posed thighs and leaves the hands at waist level alone", async (): Promise<void> => {
      let matrix: IHumanCaptureActionScene | undefined;
      let model: THREE.Object3D | undefined;
      try {
        const subject: IHumanCaptureFigure = createHumanCaptureTubeFigure(wearer);
        const { root, instance: { model: { object } } }: IHumanCaptureFigure = subject;
        model = object;
        let latest: IAutoMovieGarmentStretchFit.IReport | undefined;
        const failures: string[] = [];
        matrix = buildHumanUnderwearMatrix(subject, garmentShots(subject, ["neutral", "seated", "hip-abduction"]), (
          prepared: IAutoMovieHumanPreparedSkin,
          current: IAutoMovieRenderModelInstance,
          choice: IAutoMovieHumanUnderwear,
        ) => {
          const { update, dispose } = prepareHumanUnderwearMount(prepared, current, choice, undefined, compiler);
          return {
            dispose,
            // The mount also draws a pose that it does not cover. No pose here may be one.
            update: (): void => {
              const report: ReturnType<typeof update> = update();
              latest = report;
              assert.ok(report.success, describeHumanGarmentCoverage(report));
            },
          };
        }, RECOLORED, { mannequin: true });
        // A non-required inspection logs a failed placement. Assert it outside the callback too.
        const show = async (name: string): Promise<void> => {
          latest = undefined;
          await matrix!.seek(timeOf(matrix!, `${name} | body | front`));
          assert.ok(latest, `Missing fit for ${name}`);
          check(latest, name);
        };
        function check(report: IAutoMovieGarmentStretchFit.IReport, name: string): void {
          if (!report.success)
            failures.push([describeHumanGarmentCoverage(report), failedPose(wearer, subject.instance, name),
              drawCrossings(object)].join(" "));
        }
        await show("neutral");
        const shorts: THREE.Object3D | undefined = model.getObjectByName("underwear.boxerBriefs");
        assert.ok(shorts instanceof THREE.Mesh && shorts.material instanceof THREE.MeshStandardMaterial);
        assert.equal(shorts.material.color.getHex(), 0x145c78);
        const positions: THREE.BufferAttribute = shorts.geometry.getAttribute("position");
        assert.ok(positions.count > 0);
        // Every point of the shorts lies nearer to a hip or a knee than to a hand.
        const joint = (bone: "leftHand" | "rightHand" | "leftUpperLeg" | "rightUpperLeg" | "leftLowerLeg" | "rightLowerLeg"): THREE.Vector3 =>
          model!.worldToLocal(subject.instance.model.bones.get(bone)!.getWorldPosition(new THREE.Vector3()));
        const hands: THREE.Vector3[] = [joint("leftHand"), joint("rightHand")];
        const legs: THREE.Vector3[] = [joint("leftUpperLeg"), joint("rightUpperLeg"), joint("leftLowerLeg"), joint("rightLowerLeg")];
        const point: THREE.Vector3 = new THREE.Vector3();
        const near = (places: readonly THREE.Vector3[]): number => Math.min(...places.map((place) => place.distanceTo(point)));
        for (let i: number = 0; i < positions.count; ++i) {
          point.fromBufferAttribute(positions, i);
          assert.ok(near(legs) < near(hands), `${i}`);
        }
        const rest: Float32Array = new Float32Array(positions.array);
        // Hip flexion and abduction each carry the thigh panels to the new pose,
        // and coverage admits both before the figure shows.
        for (const name of ["seated", "hip-abduction"]) {
          const previous: Float32Array = new Float32Array(positions.array);
          await show(name);
          assert.ok(root.visible && shorts.visible, failures.join("\n"));
          assert.ok(previous.some((value: number, i: number): boolean => Math.abs(value - positions.array[i]!) > 0.01));
        }
        await show("neutral");
        assert.deepEqual(positions.array, rest);
        assert.deepEqual(failures, []);
      } finally {
        matrix?.dispose();
      }
      assert.equal(model.getObjectByName("underwear.boxerBriefs"), undefined);
      await assert.rejects(matrix.seek(0), /Disposed garment/u);
    }, 900_000);
  });
});

/** Expect that a choice never shows a layer on a skin. */
function refuse(
  skin: IAutoMovieHumanPreparedSkin,
  choice: IAutoMovieHumanUnderwear,
  reason: RegExp,
  compiler?: AutoMovieCompiler,
): void {
  const template = AutoMovieRenderPreparedModel.prepare(skin.model);
  const instance = template.instantiate();
  try {
    assert.throws(() => prepareHumanUnderwearMount(skin, instance, choice, undefined, compiler).update(), reason);
    instance.model.object.traverse(({ name, visible }) =>
      assert.ok(!name.startsWith("underwear.") || !visible));
  } finally {
    instance.dispose();
    template.dispose();
  }
}

function withFin(): IAutoMovieHumanPreparedSkin {
  return AutoMovieHumanPreparedSkin.prepare(createHumanTubeConstruction(1, {
    contact: false,
    branches: [{
      id: "fin", anchor: "chest",
      turns: [{ id: "fold", direction: { x: 0, y: 1, z: 0 }, range: { least: -45, most: 80 } }],
      frame: { position: { x: 0, y: 0, z: -0.12 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      sections: [0, 0.1].map((at) => ({ at, outline: [
        { x: 0.02, y: 0 }, { x: 0, y: 0.02 }, { x: -0.02, y: 0 },
      ] })),
    }],
  }));
}

it("requires each physical attachment before fitting even when the body is present", () => {
  const skin = withFin();
  const template = AutoMovieRenderPreparedModel.prepare({
    ...skin.model, parts: skin.model.parts.filter(({ id }) => id !== "branch/fin"),
  });
  const instance = template.instantiate();
  try {
    assert.throws(() => mountHumanDressingFit(skin, instance,
      () => assert.fail("Cannot fit before the attachment is present.")), /branch\/fin/u);
    assert.throws(() => prepareHumanUnderwearMount(skin, instance, CHOICE), /branch\/fin/u);
    assert.equal(instance.model.object.getObjectByName("underwear.bra"), undefined);
  } finally {
    instance.dispose();
    template.dispose();
  }
});

it("passes each posed source and obstacle to one fit and reveals only the approved draw buffers", () => {
  const skin = withFin();
  const template = AutoMovieRenderPreparedModel.prepare(skin.model);
  const instance = template.instantiate();
  const { object, parts } = instance.model;
  const material = new THREE.MeshBasicMaterial();
  let shift = 0;
  class SeamCopy extends THREE.SkinnedMesh {
    override getVertexPosition(_index: number, point: THREE.Vector3): THREE.Vector3 {
      assert.ok(this.parent instanceof THREE.SkinnedMesh);
      this.parent.getVertexPosition(0, point);
      point.x += shift;
      return point;
    }
  }
  const copy = new SeamCopy(new THREE.BufferGeometry(), material);
  let mount: IHumanUnderwearMount | undefined;
  try {
    const body = parts.get("body");
    const fin = parts.get("branch/fin");
    assert.ok(body instanceof THREE.SkinnedMesh && fin instanceof THREE.SkinnedMesh);
    const pieces = surfaces(instance);
    const source = body.geometry.userData.automovieSourceVertices;
    copy.userData.automovieMorphRegion = true;
    copy.geometry.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0], 3));
    copy.geometry.userData.automovieSourceVertices = new Int32Array([source?.[0] ?? 0]);
    body.add(copy);
    const layers = [CHOICE.top, CHOICE.bottom].map((name) => ({
      name, color: { r: 0, g: 0, b: 0, a: 1, hex: null },
      positions: new Float64Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), indices: [0, 1, 2],
    }));
    const covered = {
      success: true, regions: ["chest", "pelvis"].map((name) => ({
        name, success: true, required: 1, uncovered: 0, unresolved: 0, reason: null,
      })),
    };
    const failed = {
      success: false, findings: ["A panel is overstretched."],
      regions: [covered.regions[0]!, { ...covered.regions[1]!, success: false, uncovered: 0.1 }],
    };
    let report: IAutoMovieGarmentStretchFit.IReport = covered;
    const poses: Float64Array[] = [];
    const fins: Float64Array[] = [];
    let requests = 0;
    const meshes: THREE.Mesh[] = [];
    mount = mountHumanDressingFit(skin, instance, () => {
      ++requests;
      return {
        layers,
        update(posed, draws, contacts, obstacles) {
          assert.equal(contacts, false);
          assert.deepEqual([...obstacles!.keys()], ["branch/fin"]);
          const rows = new Float64Array(skin.coordinates.length);
          const point = new THREE.Vector3();
          for (const part of pieces) {
            const mapping = part.geometry.userData.automovieSourceVertices;
            for (let i = 0; i < part.geometry.getAttribute("position").count; ++i)
              part.getVertexPosition(i, point).toArray(rows, 3 * (mapping?.[i] ?? i));
          }
          poses.push(Float64Array.from(posed));
          assert.deepEqual(poses.at(-1), rows);
          const expected = new Float64Array(fin.geometry.getAttribute("position").count * 3);
          for (let i = 0; i < expected.length; i += 3)
            fin.getVertexPosition(i / 3, point).toArray(expected, i);
          fins.push(Float64Array.from(obstacles!.get("branch/fin")!));
          assert.deepEqual(fins.at(-1), expected);
          assert.equal(draws.length, meshes.length);
          for (const [i, mesh] of meshes.entries()) {
            assert.equal(mesh.visible, false);
            assert.equal(draws[i], mesh.geometry.getAttribute("position").array);
            draws[i]![2] = poses.length;
          }
          return report;
        },
      };
    }, undefined, true);
    for (const name of PIECES) {
      const mesh = object.getObjectByName(name);
      assert.ok(mesh instanceof THREE.Mesh && !mesh.visible);
      meshes.push(mesh);
    }
    const fold = (value: number): void => {
      assert.deepEqual(instance.applyPose({ root: null, values: [
        { coordinate: { of: "branch/fin", axis: "fold" }, value },
      ] }), []);
      object.updateMatrixWorld(true);
    };
    const shown = (): void => {
      assert.equal(mount!.update(), covered);
      for (const mesh of meshes) {
        assert.ok(mesh.visible);
        assert.equal(mesh.geometry.getAttribute("position").getZ(0), poses.length);
      }
    };
    const hidden = (): void => assert.ok(meshes.every((mesh) => !mesh.visible));
    fold(0);
    shown();
    shift = 0.001;
    assert.throws(() => mount!.update(), /Divergent garment skin copies/u);
    hidden();
    for (shift of [Number.NaN, Infinity, -Infinity, Number.MAX_VALUE]) {
      assert.throws(() => mount!.update(), /outside the draw range/u);
      hidden();
    }
    shift = 0;
    const triangles = meshes[1]!.geometry.index!;
    triangles.setX(0, 1);
    assert.throws(() => mount!.update(), /Changed garment triangle/u);
    hidden();
    triangles.setX(0, 0);
    const geometry = meshes[1]!.geometry;
    const previous = geometry.drawRange.count;
    for (const count of [triangles.count - 1, Number.NaN]) {
      geometry.setDrawRange(0, count);
      assert.throws(() => mount!.update(), /Invalid garment draw binding/u);
      hidden();
    }
    geometry.setDrawRange(0, previous);
    assert.equal(poses.length, 1);
    fold(45);
    report = failed;
    assert.throws(() => mount!.update(), (error: Error) =>
      error.cause === failed && error.message.includes("overstretched") && error.message.includes("pelvis"));
    hidden();
    assert.deepEqual(poses[0], poses[1]);
    assert.notDeepEqual(fins[0], fins[1]);
    fold(0);
    report = covered;
    shown();
    assert.deepEqual(poses[0], poses[2]);
    assert.deepEqual(fins[0], fins[2]);
    instance.applyShape({ positions: new Map([["body", skin.bodyMesh.positions]]) });
    assert.throws(() => mount!.update(), /Changed garment rest shape/u);
    hidden();
    assert.equal(poses.length, 3);
    assert.equal(requests, 1);
  } finally {
    mount?.dispose();
    copy.removeFromParent();
    copy.geometry.dispose();
    material.dispose();
    instance.dispose();
    template.dispose();
  }
});

it.each(["body", "branch/fin"] as const)(
  "rejects a detached %s even in an identical parent frame and recovers on return",
  (id) => {
    const skin = withFin();
    const template = AutoMovieRenderPreparedModel.prepare(skin.model);
    const instance = template.instantiate();
    const other = new THREE.Group();
    let mount: IHumanUnderwearMount | undefined;
    let updates = 0;
    try {
      const part = instance.model.parts.get(id)!;
      const parent = part.parent!;
      mount = mountHumanDressingFit(skin, instance, () => ({
        layers: [{
          name: CHOICE.bottom, color: { r: 0, g: 0, b: 0, a: 1, hex: null },
          positions: new Float64Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), indices: [0, 1, 2],
        }],
        update() {
          ++updates;
          return { success: true, regions: [] };
        },
      }));
      const mesh = instance.model.object.getObjectByName("underwear.boxerBriefs")!;
      instance.model.object.updateMatrixWorld(true);
      mount.update();
      assert.ok(mesh.visible);
      other.add(part);
      try {
        other.updateMatrixWorld(true);
        assert.ok(part.matrixWorld.equals(instance.model.object.matrixWorld));
        assert.throws(() => mount!.update(), /garment (?:obstacle|skin|wearer)/iu);
        assert.ok(!mesh.visible);
        assert.equal(updates, 1);
      } finally {
        parent.add(part);
      }
      instance.model.object.updateMatrixWorld(true);
      mount.update();
      assert.ok(mesh.visible);
      assert.equal(updates, 2);
    } finally {
      mount?.dispose();
      instance.dispose();
      template.dispose();
    }
  },
);

it("draws nothing on a body whose pelvis is open", (): void => {
  refuse(bindHumanTube(false).skin, CHOICE,
    /Cannot (?:measure the wearer|resolve the fitted sports set)|Garment coverage failed/u);
}, 900_000);
