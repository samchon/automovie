import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { bindHumanTube } from "../../../internal/test/skin-rig/bindHumanTube";
import { createHumanCaptureTubeFigure } from "../../../internal/test/skin-rig/createHumanCaptureTubeFigure";
import type { IHumanCaptureFigure } from "../IHumanCaptureFigure";
import type { IHumanCaptureShot } from "../IHumanCaptureShot";
import type { IHumanCaptureSurveyScene } from "../IHumanCaptureSurveyScene";
import { buildHumanCaptureSurvey } from "../buildHumanCaptureSurvey";
import { prepareHumanCapturePoses } from "../prepareHumanCapturePoses";
import { HUMAN_HEAD_FACES } from "./HUMAN_HEAD_FACES";
import { listHumanHeadShots } from "./listHumanHeadShots";

/** The tube stands 1,640 mm tall. The other two heights are ANSUR 1988's women's means, scaled to it. */
const STATURE: number = 1640;
const SIDE_NECK: number = 1396.5 * STATURE / 1628.5;
const NOTCH: number = 1330.3 * STATURE / 1628.5;

test("every picture of a head begins at the neck and shows nothing of the body below its lower edge", async (): Promise<void> => {
  const figure: IHumanCaptureFigure = createHumanCaptureTubeFigure(bindHumanTube(false).skin);
  const { camera, instance, prepared, touch }: IHumanCaptureFigure = figure;
  try {
    const shots: readonly IHumanCaptureShot[] = listHumanHeadShots(
      { stature: STATURE, sideNeckPointHeight: SIDE_NECK, suprasternaleHeight: NOTCH },
      prepareHumanCapturePoses(prepared, touch),
    );
    const matrix: IHumanCaptureSurveyScene = buildHumanCaptureSurvey(figure, shots);
    const point: THREE.Vector3 = new THREE.Vector3();
    const above: number = STATURE / 1000;
    let [inside, hidden]: [number, number] = [0, 0];
    for (const [index, { label, region, view }] of shots.entries()) {
      assert.ok(typeof region !== "string" && region.name === "head", label);
      assert.equal(view.direction[1], 0, label);
      // An opened jaw comes down to the neck, so its picture reaches halfway to the notch of the breastbone.
      const opened: boolean = HUMAN_HEAD_FACES[label.split(" | ")[0]!]?.jawOpen !== undefined;
      const below: number = (opened ? (SIDE_NECK + NOTCH) / 2 : SIDE_NECK) / 1000;
      await matrix.seek(index);
      const middle: THREE.Vector3 = instance.model.bones.get("head")!.getWorldPosition(new THREE.Vector3());
      const range: number = camera.position.distanceTo(middle);
      instance.model.parts.get("body")!.traverseVisible((mesh): void => {
        if (!(mesh instanceof THREE.Mesh)) return;
        for (let i = 0; i < mesh.geometry.getAttribute("position").count; ++i) {
          mesh.getVertexPosition(i, point).applyMatrix4(mesh.matrixWorld);
          const height: number = point.y;
          // Seen level from `range`, half a metre of depth moves the edge of a 0.35 m picture by this much at most.
          const edge: number = 0.175 * 0.5 / range;
          const { y }: THREE.Vector3 = point.project(camera);
          if (height < below - edge) {
            ++hidden;
            assert.ok(y < -1, `${label} shows skin ${Math.round(1000 * (below - height))} mm under its lower edge`);
          } else if (height > below + edge && height < above) {
            ++inside;
            assert.ok(y > -1 && y < 1, `${label} cuts the head at ${height}`);
          }
        }
      });
    }
    assert.ok(inside > 0 && hidden > 0);
    // The head turn and the raised brow must not close the eye on their own.
    const controls = shots.filter(({ action }) => action.name === "turn-open" || action.name === "turn-wink");
    assert.deepEqual(controls.map(({ label }) => label), ["turn-open | head | front", "turn-wink | head | front"]);
    assert.deepEqual(controls[0]!.view, controls[1]!.view);
    assert.deepEqual(controls[0]!.region, controls[1]!.region);
    for (const [blink, { action }] of controls.entries())
      assert.deepEqual(action.pose.values, [
        { coordinate: { of: "head", axis: "twist" }, value: 10 },
        { coordinate: { of: "browOuterUpLeft" }, value: 0.5 },
        { coordinate: { of: "eyeBlinkLeft" }, value: blink },
      ]);
    // The same rest stands at both ends, so what a face leaves behind shows.
    const last: IHumanCaptureShot = shots.at(-3)!;
    assert.equal(last.label, "return | head | front");
    assert.deepEqual(last.action.pose, shots[0]!.action.pose);
  } finally {
    figure.dispose();
  }
});

test("a picture whose heights are turned round is refused", async (): Promise<void> => {
  const figure: IHumanCaptureFigure = createHumanCaptureTubeFigure(bindHumanTube(false).skin);
  try {
    const shots: readonly IHumanCaptureShot[] = listHumanHeadShots(
      { stature: STATURE, sideNeckPointHeight: 2 * STATURE, suprasternaleHeight: NOTCH },
      prepareHumanCapturePoses(figure.prepared, figure.touch),
    );
    await assert.rejects(buildHumanCaptureSurvey(figure, shots).seek(0), /end above the height/u);
  } finally {
    figure.dispose();
  }
});
