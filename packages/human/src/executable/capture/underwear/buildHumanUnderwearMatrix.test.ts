import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanUnderwear,
} from "@automovie/interface";
import type { IAutoMovieRenderModelInstance } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { beforeAll, test, vi, type MockInstance } from "vitest";

import { bindHumanTube } from "../../../internal/test/skin-rig/bindHumanTube";
import { createHumanCaptureTubeFigure } from "../../../internal/test/skin-rig/createHumanCaptureTubeFigure";
import type { IHumanCaptureActionScene } from "../IHumanCaptureActionScene";
import type { IHumanCaptureFigure } from "../IHumanCaptureFigure";
import { listHumanCaptureShots } from "../listHumanCaptureShots";
import { prepareHumanCapturePoses } from "../prepareHumanCapturePoses";
import { buildHumanUnderwearMatrix } from "./buildHumanUnderwearMatrix";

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
