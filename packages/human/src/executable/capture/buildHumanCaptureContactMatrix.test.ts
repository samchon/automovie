import assert from "node:assert/strict";
import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";
import type {
  AutoMovieClinicalAxis,
  AutoMovieHumanoidBone,
  IAutoMovieCaptureCell,
  IAutoMovieCaptureComparison,
  IAutoMovieCaptureCompleteRecord,
  IAutoMovieCaptureDrawing,
  IAutoMovieCaptureInstant,
  IAutoMovieCaptureStorage,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinInstance,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
} from "@automovie/interface";
import {
  AutoMovieRenderCapture,
  AutoMovieRenderCaptureFolder,
  AutoMovieRenderPreparedModel,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderModelInstance,
  type IAutoMovieRenderPreparedModel,
} from "@automovie/render";
import * as THREE from "three";
import { test } from "vitest";

import { prepareHumanSkinTube } from "../../internal/test/skin-rig/prepareHumanSkinTube";
import { buildHumanCaptureContactMatrix } from "./buildHumanCaptureContactMatrix";
import { humanCaptureSeatedKnees } from "./humanCaptureSeatedKnees";
import { humanCaptureSphereDistance } from "./humanCaptureSphereDistance";

interface IContactView {
  camera: THREE.PerspectiveCamera;
  matrix: IAutoMovieRenderDrawScene;
  instance: IAutoMovieRenderModelInstance;
  prepared: IAutoMovieHumanPreparedSkin;
}

function createContactView(options?: { readback?: boolean }): IContactView {
  const prepared: IAutoMovieHumanPreparedSkin = prepareHumanSkinTube(false).skin;
  const template: IAutoMovieRenderPreparedModel =
    AutoMovieRenderPreparedModel.prepare(prepared.model);
  const instance: IAutoMovieRenderModelInstance = template.instantiate(
    prepared.jointAxes,
    prepared.restFrames,
  );
  const root: THREE.Group = new THREE.Group();
  root.rotation.y = -Math.PI / 2;
  root.add(instance.model.object);
  const scene: THREE.Scene = new THREE.Scene();
  scene.add(root);
  root.updateMatrixWorld(true);
  const bounds: THREE.Box3 = new THREE.Box3().setFromObject(root);
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(35, 1);
  const matrix: IAutoMovieRenderDrawScene = buildHumanCaptureContactMatrix({
    person: "tube",
    prepared,
    instance,
    root,
    scene,
    camera,
    centre: bounds.getCenter(new THREE.Vector3()),
    neutralDistance: humanCaptureSphereDistance(
      bounds.getSize(new THREE.Vector3()).length() / 2,
    ),
    raster: 128,
    ...(options?.readback === undefined ? {} : { readback: options.readback }),
    dispose: (): void => {
      instance.dispose();
      template.dispose();
    },
  });
  return { matrix, instance, prepared, camera };
}

test("the seated and reaching views retain the contact landmarks", async (): Promise<void> => {
  const { matrix, instance, camera }: IContactView = createContactView();
  const clipped: string[] = [];
  try {
    for (const [frame, instant] of matrix.instants!.entries()) {
      const [pose]: string[] = instant.label.split(" | ");
      const arm: boolean = pose === "arm-across-chest";
      const elbow: boolean = pose === "elbow-deep-flexion";
      if (!arm && !elbow && pose !== "seated-thighs-together" && pose !== "legs-crossed")
        continue;
      await matrix.seek(frame);
      if (arm && !instant.label.includes(" | body | ")) {
        const chest: THREE.Vector3 = instance.model.bones.get("upperChest")!
          .getWorldPosition(new THREE.Vector3());
        if (camera.position.z <= chest.z)
          clipped.push(instant.label + " behind head");
      }
      const landmarks: readonly AutoMovieHumanoidBone[] = arm
        ? ["rightUpperArm", "rightLowerArm", "rightHand", "rightMiddleDistal", "leftUpperArm"]
        : elbow
          ? [
              "rightUpperArm", "rightLowerArm", "rightHand", "rightIndexDistal",
              "rightMiddleDistal", "jaw", "leftUpperArm",
            ]
          : ["hips", "leftLowerLeg", "rightLowerLeg"];
      for (const bone of landmarks) {
        const point: THREE.Vector3 = instance.model.bones.get(bone)!
          .getWorldPosition(new THREE.Vector3()).project(camera);
        if (Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)) > 1)
          clipped.push(instant.label + " " + bone);
      }
    }
    assert.deepEqual(clipped, []);
  } finally {
    matrix.dispose();
  }
});

test("a seated knee can meet the other at the medial limit", (): void => {
  const { matrix, prepared }: IContactView = createContactView();
  try {
    const joints: IAutoMovieJointPose[] = humanCaptureSeatedKnees(
      {
        ...prepared,
        bodyMesh: {
          ...prepared.bodyMesh,
          positions: [-1, 0, 0, 1, 0, 0, 0, 2, 0],
          indices: [0, 1, 2],
        },
      },
      (
        _bone: AutoMovieHumanoidBone,
        _axis: AutoMovieClinicalAxis,
        end: "min" | "max",
      ): number => end === "min" ? 0 : 70,
      90,
    );
    assert.deepEqual(
      joints.filter((joint: IAutoMovieJointPose): boolean =>
        joint.bone.endsWith("UpperLeg"),
      ).map((joint: IAutoMovieJointPose): number | null => joint.abduction),
      [0, 0],
    );
  } finally {
    matrix.dispose();
  }
});

test("the two seated poses distinguish adjacent and crossed knees", async (): Promise<void> => {
  const { matrix, instance }: IContactView = createContactView();
  function span(segment: "UpperLeg" | "LowerLeg"): THREE.Vector3 {
    const left: THREE.Vector3 = instance.model.bones
      .get(`left${segment}`)!.getWorldPosition(new THREE.Vector3());
    return instance.model.bones
      .get(`right${segment}`)!.getWorldPosition(new THREE.Vector3()).sub(left);
  }
  try {
    for (const pose of ["seated-thighs-together", "legs-crossed"]) {
      const frame: number = matrix.instants!.findIndex(
        (instant: IAutoMovieCaptureInstant): boolean =>
          instant.label === `${pose} | front`,
      );
      assert.ok(frame >= 0);
      await matrix.seek(frame);
      const hips: THREE.Vector3 = span("UpperLeg");
      const knees: THREE.Vector3 = span("LowerLeg");
      const ratio: number = knees.dot(hips) / hips.lengthSq();
      if (pose === "seated-thighs-together")
        assert.ok(ratio > 0 && ratio < 1, `Knee span in hip widths: ${ratio}`);
      else {
        assert.ok(ratio < 0);
        assert.ok(knees.y > 0);
      }
    }
  } finally {
    matrix.dispose();
  }
});

test("the cheek reach points the palm up toward the temple", async (): Promise<void> => {
  const { matrix, instance }: IContactView = createContactView();
  try {
    const frame: number = matrix.instants!.findIndex(
      (instant: IAutoMovieCaptureInstant): boolean =>
        instant.label === "hand-on-cheek | front",
    );
    assert.ok(frame >= 0);
    await matrix.seek(frame);
    const wrist: THREE.Vector3 = instance.model.bones.get("rightHand")!
      .getWorldPosition(new THREE.Vector3());
    const axis: THREE.Vector3 = instance.model.bones.get("rightMiddleProximal")!
      .getWorldPosition(new THREE.Vector3()).sub(wrist);
    assert.ok(axis.y > 0);
    assert.ok(
      Math.hypot(axis.x, axis.z) <= Tolerance.FILM_REFINEMENT,
      String(axis.toArray()),
    );
  } finally {
    matrix.dispose();
  }
});

test("the contact survey reaches the cheek and opposite chest", async (): Promise<void> => {
  const { matrix, camera }: IContactView = createContactView();
  const missed: string[] = [];
  try {
    for (const [pose, regions] of [
      ["hand-on-cheek", ["head", "jaw"]],
      ["arm-across-chest", ["upperChest", "chest", "leftShoulder", "leftUpperArm"]],
    ] as const) {
      const frame: number = matrix.instants!.findIndex(
        (instant: IAutoMovieCaptureInstant): boolean =>
          instant.label === `${pose} | front`,
      );
      assert.ok(frame >= 0);
      await matrix.seek(frame);
      const audit: IAutoMovieInspectionDiagnostics = matrix.inspectPlaced!({
        time: { filmTime: frame },
        scene: matrix.scene,
        camera,
        width: matrix.width,
        height: matrix.height,
        mode: "capture",
      });
      const reached: IAutoMovieInspectionDiagnostics.IFinding | undefined = audit.findings.find(
        (finding: IAutoMovieInspectionDiagnostics.IFinding): boolean =>
          regions.some((region: string): boolean =>
            finding.key === `${pose}:rightHand|${region}` ||
            finding.key === `${pose}:${region}|rightHand`,
          ) && finding.code !== "apart",
      );
      if (reached === undefined) {
        missed.push(pose);
        continue;
      }
      const measures: readonly IAutoMovieInspectionDiagnostics.IMeasurement[] =
        reached.witness?.measurements ?? [];
      const depths: number[] = [];
      for (const side of ["first", "second"]) {
        const directional: IAutoMovieInspectionDiagnostics.IMeasurement | undefined =
          measures.find(
            (item: IAutoMovieInspectionDiagnostics.IMeasurement): boolean =>
              item.name === side + " region depth",
          );
        assert.equal(directional?.unit, "m");
        assert.ok(typeof directional?.value === "number");
        depths.push(directional.value);
        const vertex: IAutoMovieInspectionDiagnostics.IMeasurement | undefined =
          measures.find(
            (item: IAutoMovieInspectionDiagnostics.IMeasurement): boolean =>
              item.name === side + " region vertex",
          );
        assert.equal(vertex !== undefined, directional.value > 0);
        if (vertex) assert.ok(Number.isInteger(vertex.value));
      }
      assert.equal(Math.max(...depths), reached.witness?.rank);
    }
    assert.deepEqual(missed, []);
  } finally {
    matrix.dispose();
  }
});

test("reopens a placed contact inspection through Render without certifying unknown topology", async (): Promise<void> => {
  const { matrix, camera, prepared }: IContactView = createContactView({ readback: false });
  const files: Map<string, Uint8Array> = new Map();
  const storage: IAutoMovieCaptureStorage = {
    mkdir: async (): Promise<void> => {},
    readdir: async (path: string): Promise<string[]> => [...files.keys()]
      .filter((key: string): boolean => key.startsWith(path + "/"))
      .map((key: string): string => key.slice(path.length + 1)),
    readFile: async (path: string): Promise<Uint8Array> => {
      const bytes: Uint8Array | undefined = files.get(path);
      assert.ok(bytes, path);
      return bytes;
    },
    writeFile: async (path: string, data: string | Uint8Array): Promise<void> => {
      files.set(path, typeof data === "string" ? new TextEncoder().encode(data) : data);
    },
    rm: async (path: string): Promise<void> => {
      files.delete(path);
    },
  };
  try {
    const frame: number = matrix.instants!.findIndex(
      (instant: IAutoMovieCaptureInstant): boolean => instant.label === "hand-on-cheek | front",
    );
    assert.ok(frame >= 0);
    await matrix.seek(frame);
    async function capture(round: string, compare: string | null): Promise<IAutoMovieCaptureCompleteRecord> {
      const planned: ReturnType<typeof AutoMovieRenderCapture.plan> =
        AutoMovieRenderCapture.plan({
          request: AutoMovieRenderCapture.parsePlanRequest(new URLSearchParams({
            at: String(frame), round,
            ...(compare === null ? {} : { compare }),
          })),
          subject: {
            name: "tube", width: matrix.width, height: matrix.height,
            fps: matrix.fps, durationSeconds: matrix.durationSeconds,
            marks: [], drawables: [], views: [],
          },
          cuts: [],
        });
      assert.ok(planned.success);
      const folder: AutoMovieRenderCaptureFolder = await AutoMovieRenderCaptureFolder.open({
        storage, root: "contact", round, compare,
      });
      const result: Awaited<ReturnType<typeof AutoMovieRenderCapture.run>> =
        await AutoMovieRenderCapture.run({
          plan: planned.value, folder, revision: round, match: "cell",
          draw: async (cell: IAutoMovieCaptureCell): Promise<IAutoMovieCaptureDrawing> => ({
            // Only the transport raster is synthetic. Inspect the actual placed tube.
            picture: {
              width: matrix.width, height: matrix.height,
              pixels: new Uint8ClampedArray(matrix.width * matrix.height * 4),
            },
            labels: [],
            diagnostics: matrix.inspectPlaced!({
              time: { filmTime: cell.time.seconds },
              scene: matrix.scene, camera, width: matrix.width, height: matrix.height,
              mode: "capture",
            }),
          }),
        });
      assert.ok(result.success);
      return result.value;
    }
    const before: IAutoMovieCaptureCompleteRecord = await capture("before", null);
    const after: IAutoMovieCaptureCompleteRecord = await capture("after", "before");
    const compared: IAutoMovieCaptureComparison | null = after.comparison;
    assert.ok(compared);
    const cell: IAutoMovieCaptureComparison.ICell = compared.inspection.cells[0]!;
    assert.equal(cell.pixels, "unknown-backend");
    assert.equal(cell.model, "partial");
    assert.ok(cell.earlierPose);
    assert.equal(cell.currentPose, cell.earlierPose);
    assert.deepEqual(
      cell.parts.find(({ path }): boolean => path === "body")?.unknown,
      prepared.revision ? ["producer", "topology"] : ["producer", "revision", "topology"],
    );
    for (const record of [before, after]) {
      const detail: IAutoMovieCaptureComparison.IDetail | null =
        AutoMovieRenderCapture.inspectPart(record, record.rows[0]!.name, "body");
      assert.equal(detail?.part?.inputs.revision, prepared.revision || null);
      const episode: IAutoMovieInspectionDiagnostics.IEpisode | undefined =
        detail?.episodes?.find(({ first }): boolean =>
          first.finding.check === "human.self-contact" && first.finding.key.startsWith("hand-on-cheek:"),
        );
      assert.ok(episode);
      assert.equal(episode.first.time.outputFrame, frame);
      assert.ok(detail?.coverage?.some(({ coverage }): boolean =>
        coverage.success && coverage.check === episode.first.finding.check &&
        coverage.key === episode.first.finding.key,
      ));
    }
  } finally {
    matrix.dispose();
  }
});

test("neutral contact views contain the entire skin", async (): Promise<void> => {
  const { matrix, camera, instance }: IContactView = createContactView();
  try {
    for (const view of ["front", "right"]) {
      const frame: number = matrix.instants!.findIndex(
        (instant: IAutoMovieCaptureInstant): boolean =>
          instant.label === `neutral | ${view}`,
      );
      assert.ok(frame >= 0);
      await matrix.seek(frame);
      const point: THREE.Vector3 = new THREE.Vector3();
      let extent: number = 0;
      instance.model.object.traverse((mesh: THREE.Object3D): void => {
        if (!(mesh instanceof THREE.Mesh)) return;
        const count: number = mesh.geometry.attributes.position.count;
        for (let vertex: number = 0; vertex < count; ++vertex) {
          mesh.getVertexPosition(vertex, point).applyMatrix4(mesh.matrixWorld).project(camera);
          extent = Math.max(extent, Math.abs(point.x), Math.abs(point.y), Math.abs(point.z));
        }
      });
      assert.ok(extent > 0 && extent < 1, `${view} extent ${extent}`);
    }
  } finally {
    matrix.dispose();
  }
});

test("frontal adduction keeps both elbows below their own shoulders", async (): Promise<void> => {
  const { matrix, instance }: IContactView = createContactView();
  try {
    const frame: number = matrix.instants!.findIndex(
      (instant: IAutoMovieCaptureInstant): boolean =>
        instant.label === "arms-adducted | front",
    );
    assert.ok(frame >= 0);
    await matrix.seek(frame);
    for (const side of ["left", "right"] as const) {
      const shoulder: THREE.Vector3 = instance.model.bones
        .get(`${side}UpperArm`)!.getWorldPosition(new THREE.Vector3());
      const elbow: THREE.Vector3 = instance.model.bones
        .get(`${side}LowerArm`)!.getWorldPosition(new THREE.Vector3());
      const delta: THREE.Vector3 = elbow.sub(shoulder);
      assert.ok(delta.y < 0);
      assert.ok(
        Math.hypot(delta.x, delta.z) < 1e-9,
        `${side} arm offset ${delta.toArray()}`,
      );
    }
  } finally {
    matrix.dispose();
  }
});

test("squat contact view reports a missing hips anchor", async (): Promise<void> => {
  const { matrix, instance }: IContactView = createContactView();
  try {
    const frame: number = matrix.instants!.findIndex(
      (instant: IAutoMovieCaptureInstant): boolean =>
        instant.label === "deep-squat | front",
    );
    assert.ok(frame >= 0);
    await matrix.seek(frame);
    const bones: Map<AutoMovieHumanoidBone, THREE.Object3D> =
      new Map(instance.model.bones);
    bones.delete("hips");
    instance.model.bones = bones;
    await assert.rejects(async (): Promise<void> => {
      await matrix.seek(frame);
    }, /hips/);
  } finally {
    matrix.dispose();
  }
});

test("contact views place the measured jaw during speech and on return to rest", async (): Promise<void> => {
  const { matrix, instance, prepared }: IContactView = createContactView();
  const probe: IAutoMovieHumanSkinInstance = prepared.instantiate();
  try {
    for (const name of ["viseme_aa", "viseme_sil", "neutral", "viseme_aa"]) {
      const frame: number = matrix.instants!.findIndex(
        (instant: IAutoMovieCaptureInstant): boolean =>
          instant.label === `${name} | front`,
      );
      assert.ok(frame >= 0, `Missing front contact view of ${name}`);
      await matrix.seek(frame);
      if (name === "viseme_sil") matrix.marks!(frame);
      assert.ok(
        probe.patch({
          expressionWeights: { viseme_aa: name === "viseme_aa" ? 1 : 0 },
        }).success,
      );
      const expected: IAutoMovieQuaternion = probe
        .resolvedBones()
        .find(
          (bone: IAutoMovieResolvedBone): boolean => bone.bone === "jaw",
        )!.localRotation;
      const actual: THREE.Quaternion =
        instance.model.bones.get("jaw")!.quaternion;
      // Unit quaternion dot product is one up to sign and double rounding.
      assert.ok(
        1 -
          Math.abs(
            actual.dot(
              new THREE.Quaternion(
                expected.x,
                expected.y,
                expected.z,
                expected.w,
              ),
            ),
          ) <
          1e-12,
        name,
      );
    }
  } finally {
    probe.dispose();
    matrix.dispose();
  }
});

test("contact placement commits the joint and expression state once per change", async (): Promise<void> => {
  const { matrix, camera }: IContactView = createContactView();
  const updates: number[] = [];
  try {
    for (const label of [
      "viseme_aa | front", "viseme_aa | right", "viseme_aa | front",
      "viseme_sil | front", "viseme_aa | front",
    ]) {
      const frame: number = matrix.instants!.findIndex(
        (instant: IAutoMovieCaptureInstant): boolean => instant.label === label,
      );
      assert.ok(frame >= 0, label);
      await matrix.seek(frame);
      const audit: IAutoMovieInspectionDiagnostics = matrix.inspectPlaced!({
        time: { filmTime: frame },
        scene: matrix.scene,
        camera,
        width: matrix.width,
        height: matrix.height,
        mode: "capture",
      });
      const cost: IAutoMovieInspectionDiagnostics.IFinding = audit.findings.find(
        (finding: IAutoMovieInspectionDiagnostics.IFinding): boolean =>
          finding.check === "human.self-contact.cost",
      )!;
      const count: IAutoMovieInspectionDiagnostics.IMeasurement =
        cost.witness!.measurements!.find(
          (item: IAutoMovieInspectionDiagnostics.IMeasurement): boolean => item.name === "poseUpdates",
        )!;
      assert.ok(typeof count.value === "number");
      updates.push(count.value);
    }
    assert.deepEqual(updates, [1, 1, 1, 2, 3]);
  } finally {
    matrix.dispose();
  }
});

test("readback: false skips GPU skin readback while preserving self-contact and cost diagnostics", async (): Promise<void> => {
  const { matrix, camera }: IContactView = createContactView({
    readback: false,
  });
  try {
    const frame: number = matrix.instants!.findIndex(
      (instant: IAutoMovieCaptureInstant): boolean =>
        instant.label === "neutral | front",
    );
    assert.ok(frame >= 0);
    await matrix.seek(frame);
    const audit: IAutoMovieInspectionDiagnostics = matrix.inspectPlaced!({
      time: { filmTime: frame },
      scene: matrix.scene,
      camera,
      width: matrix.width,
      height: matrix.height,
      mode: "capture",
      auditRaster: {
        renderer: {} as unknown as THREE.WebGLRenderer,
        factor: 1,
      },
    });
    assert.ok(
      audit.findings.some(
        (finding: IAutoMovieInspectionDiagnostics.IFinding): boolean =>
          finding.check === "human.self-contact.cost",
      ),
    );
    assert.equal(
      audit.findings.some(
        (finding: IAutoMovieInspectionDiagnostics.IFinding): boolean =>
          finding.check === "human.self-contact.gpu",
      ),
      false,
    );
  } finally {
    matrix.dispose();
  }
});
