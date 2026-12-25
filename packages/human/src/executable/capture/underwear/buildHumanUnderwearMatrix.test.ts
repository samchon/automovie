import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanUnderwear,
} from "@automovie/interface";
import type { IAutoMovieRenderModelInstance } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { beforeAll, test, vi, type MockInstance } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../../../internal/test/people/HUMAN_TEST_PEOPLE";
import { createHumanCaptureTubeFigure } from "../../../internal/test/skin-rig/createHumanCaptureTubeFigure";
import { humanTestSharedStore } from "../../../internal/test/skin-rig/humanTestSharedStore";
import { prepareHumanMasterSkin } from "../../../internal/test/skin-rig/prepareHumanMasterSkin";
import { bindHumanTube } from "../../../internal/test/skin-rig/bindHumanTube";
import type { IHumanCaptureActionScene } from "../IHumanCaptureActionScene";
import type { IHumanCaptureFigure } from "../IHumanCaptureFigure";
import { listHumanCaptureShots } from "../listHumanCaptureShots";
import { prepareHumanCapturePoses } from "../prepareHumanCapturePoses";
import { buildHumanUnderwearMatrix } from "./buildHumanUnderwearMatrix";
import { describeHumanGarmentCoverage } from "./describeHumanGarmentCoverage";
import { prepareHumanUnderwearMount } from "./prepareHumanUnderwearMount";

function timeOf({ instants }: IHumanCaptureActionScene, label: string): number {
  const found = instants!.find((instant) => instant.label === label);
  assert.ok(found, label);
  return found.seconds;
}

/** The poses of a garment test from the front, and the first ones from the back too. */
function garmentShots(figure: IHumanCaptureFigure, poses: readonly string[]): ReturnType<typeof listHumanCaptureShots> {
  const pose: ReturnType<typeof prepareHumanCapturePoses> = prepareHumanCapturePoses(figure.prepared, figure.touch);
  return listHumanCaptureShots(["front", "back"].map((view) => ({ actions: poses.map(pose), of: ["body"], from: [view] })));
}

const SET: IAutoMovieHumanUnderwear = { top: "bra", bottom: "boxerBriefs", color: "#145c78" };

let tubeSkin: IAutoMovieHumanPreparedSkin;
beforeAll((): void => {
  tubeSkin = bindHumanTube(false).skin;
});

test("fitted layers follow posed knees once per pose, and a person whose garment fails is drawn without it", async (): Promise<void> => {
  const figure: IHumanCaptureFigure = createHumanCaptureTubeFigure(tubeSkin);
  const { root }: IHumanCaptureFigure = figure;
  const knees: THREE.Vector3[] = [];
  let hideTop: boolean = false;
  let fails: boolean = false;
  const pieces: THREE.Mesh[] = [];
  let disposed: boolean = false;
  const shots: ReturnType<typeof garmentShots> = garmentShots(figure, ["neutral", "seated", "sprint"]);
  const matrix: IHumanCaptureActionScene = buildHumanUnderwearMatrix(figure, shots, (
    _prepared: IAutoMovieHumanPreparedSkin,
    current: IAutoMovieRenderModelInstance,
    choice: IAutoMovieHumanUnderwear,
  ) => {
    const body: THREE.Object3D | undefined = current.model.parts.get("body");
    assert.ok(body instanceof THREE.SkinnedMesh);
    assert.ok(body.material instanceof THREE.MeshStandardMaterial);
    assert.ok(body.matrixWorld.equals(current.model.object.matrixWorld));
    assert.equal(body.material.vertexColors, false);
    const material: THREE.MeshStandardMaterial = new THREE.MeshStandardMaterial({ color: choice.color });
    const geometry: THREE.BoxGeometry = new THREE.BoxGeometry();
    const top: THREE.Mesh = new THREE.Mesh(geometry, material);
    const bottom: THREE.Mesh = new THREE.Mesh(geometry, material);
    top.name = `underwear.${choice.top}`;
    bottom.name = `underwear.${choice.bottom}`;
    current.model.object.add(top, bottom);
    pieces.push(top, bottom);
    return {
      update(): void {
        if (fails) throw new Error("no place on this pose");
        top.visible = !hideTop;
        bottom.visible = true;
        knees.push(current.model.bones.get("rightLowerLeg")!.getWorldPosition(new THREE.Vector3()));
      },
      dispose(): void {
        disposed = true;
        current.model.object.remove(top, bottom);
        material.dispose();
        geometry.dispose();
      },
    };
  }, SET, { mannequin: true });
  const show = (label: string): Promise<void> => matrix.seek(timeOf(matrix, label));
  const told: MockInstance<typeof console.error> = vi.spyOn(console, "error").mockImplementation((): void => {});
  try {
    assert.equal(root.visible, false);
    for (const view of ["front", "back", "front"]) await show(`neutral | body | ${view}`);
    assert.equal(root.visible, true);
    assert.equal(knees.length, 1);
    await show("seated | body | front");
    await show("sprint | body | front");
    assert.ok(knees[0]!.distanceTo(knees[1]!) > 0.01);
    assert.ok(knees[1]!.distanceTo(knees[2]!) > 0.01);
    hideTop = true;
    assert.equal(told.mock.calls.length, 0);
    await show("seated | body | front");
    assert.equal(root.visible, true);
    assert.deepEqual(pieces.map(({ visible }) => visible), [false, true]);
    assert.equal(told.mock.calls.length, 1);
    assert.match(String(told.mock.calls[0]![0]), /opaque garment surface underwear\.bra/u);
    hideTop = false;
    fails = true;
    await show("neutral | body | front");
    assert.equal(root.visible, true);
    assert.deepEqual(pieces.map(({ visible }) => visible), [false, false]);
    assert.equal(told.mock.calls.length, 2);
    assert.match(String(told.mock.calls[1]![1]), /no place on this pose/u);
    fails = false;
    await show("sprint | body | back");
    assert.equal(root.visible, true);
    assert.equal(knees.length, 5);
    assert.ok(knees[2]!.distanceTo(knees[4]!) < 1e-12);
    assert.deepEqual(pieces.map(({ visible }) => visible), [true, true]);
  } finally {
    told.mockRestore();
    matrix.dispose();
  }
  assert.ok(disposed);
});

test("a person whose garments cannot be mounted is drawn without them, and the rest follows each pose", async (): Promise<void> => {
  const figure: IHumanCaptureFigure = createHumanCaptureTubeFigure(tubeSkin);
  const told: MockInstance<typeof console.error> = vi.spyOn(console, "error").mockImplementation((): void => {});
  let followed: number = 0;
  const matrix: IHumanCaptureActionScene = buildHumanUnderwearMatrix(
    figure, garmentShots(figure, ["neutral", "seated"]), () => { throw new Error("no measures"); }, SET,
    { mannequin: true, follow: (): void => { ++followed; } },
  );
  try {
    for (const pose of ["neutral", "seated"]) {
      await matrix.seek(timeOf(matrix, `${pose} | body | front`));
      assert.equal(figure.root.visible, true);
    }
    assert.equal(followed, 2);
    assert.deepEqual(told.mock.calls.map(([text, error]) => [text, String(error)]), [
      ["The person is drawn without the garments:", "Error: no measures"],
    ]);
  } finally {
    told.mockRestore();
    matrix.dispose();
  }
});

test("the sports set follows posed thighs and leaves the hands at waist level alone", async (): Promise<void> => {
  const shared = humanTestSharedStore.acquire();
  let compiler: AutoMovieCompiler | undefined;
  let matrix: IHumanCaptureActionScene | undefined;
  let model: THREE.Object3D | undefined;
  try {
    compiler = new AutoMovieCompiler({ shared });
    const activeCompiler: AutoMovieCompiler = compiler;
    const figure: IHumanCaptureFigure = createHumanCaptureTubeFigure(prepareHumanMasterSkin(HUMAN_TEST_PEOPLE.averageWoman));
    const { root, instance: { model: { object } } }: IHumanCaptureFigure = figure;
    model = object;
    matrix = buildHumanUnderwearMatrix(figure, garmentShots(figure, ["neutral", "seated", "hip-abduction"]), (
      prepared: IAutoMovieHumanPreparedSkin,
      current: IAutoMovieRenderModelInstance,
      choice: IAutoMovieHumanUnderwear,
    ) => {
      const { update, dispose } = prepareHumanUnderwearMount(prepared, current, choice, undefined, activeCompiler);
      return {
        dispose,
        // The mount also draws a pose that it does not cover. No pose here may be one.
        update: (): void => {
          const report: ReturnType<typeof update> = update();
          assert.ok(report.success, describeHumanGarmentCoverage(report));
        },
      };
    }, SET, { mannequin: true });
    const show = (name: string): Promise<void> => matrix!.seek(timeOf(matrix!, `${name} | body | front`));
    await show("neutral");
    const shorts: THREE.Object3D | undefined = model.getObjectByName("underwear.boxerBriefs");
    assert.ok(shorts instanceof THREE.Mesh);
    const positions: THREE.BufferAttribute = shorts.geometry.getAttribute("position");
    assert.ok(positions.count > 0);
    // Every point of the shorts lies nearer to a hip or a knee than to a hand.
    const joint = (bone: "leftHand" | "rightHand" | "leftUpperLeg" | "rightUpperLeg" | "leftLowerLeg" | "rightLowerLeg"): THREE.Vector3 =>
      model!.worldToLocal(figure.instance.model.bones.get(bone)!.getWorldPosition(new THREE.Vector3()));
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
      assert.ok(root.visible && shorts.visible);
      assert.ok(previous.some((value: number, i: number): boolean => Math.abs(value - positions.array[i]!) > 0.01));
    }
    await show("neutral");
    assert.deepEqual(positions.array, rest);
  } finally {
    try {
      matrix?.dispose();
    } finally {
      try {
        compiler?.close();
      } finally {
        humanTestSharedStore.release();
      }
    }
  }
  assert.equal(model.getObjectByName("underwear.boxerBriefs"), undefined);
  await assert.rejects(matrix.seek(0), /Disposed garment/u);
}, 900_000);
