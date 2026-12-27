import type {
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanUnderwear,
} from "@automovie/interface";
import type { IAutoMovieRenderModelInstance } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { beforeAll, test } from "vitest";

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

test("fitted layers follow posed knees once per pose, and nobody is drawn in a pose without them", async (): Promise<void> => {
  const figure: IHumanCaptureFigure = createHumanCaptureTubeFigure(tubeSkin);
  const { root }: IHumanCaptureFigure = figure;
  const knees: THREE.Vector3[] = [];
  let hideTop: boolean = false;
  let fails: boolean = false;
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
    await assert.rejects(show("seated | body | front"), /seated.*opaque garment surface underwear\.bra/u);
    assert.equal(root.visible, false);
    hideTop = false;
    fails = true;
    await assert.rejects(show("neutral | body | front"), /neutral.*no place on this pose/u);
    assert.equal(root.visible, false);
    fails = false;
    await show("sprint | body | back");
    assert.equal(root.visible, true);
    assert.equal(knees.length, 5);
    assert.ok(knees[2]!.distanceTo(knees[4]!) < 1e-12);
  } finally {
    matrix.dispose();
  }
  assert.ok(disposed);
});

test("nobody is drawn whose garments cannot be mounted or who has no lower one", (): void => {
  const figure: IHumanCaptureFigure = createHumanCaptureTubeFigure(tubeSkin);
  const refuse = (choice: IAutoMovieHumanUnderwear, reason: RegExp): void => {
    assert.throws(() => buildHumanUnderwearMatrix(
      figure, garmentShots(figure, ["neutral"]), () => { throw new Error("no measures"); }, choice, { mannequin: true },
    ), reason);
    assert.equal(figure.root.visible, false);
  };
  try {
    refuse(SET, /neutral.*no measures/u);
    refuse({ ...SET, bottom: "none" }, /neutral.*Missing lower garment/u);
  } finally {
    figure.dispose();
  }
});
