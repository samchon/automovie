import type { IAutoMovieGarmentStretchFit } from "@automovie/interface";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import { HUMAN_TEST_PEOPLE } from "../../../internal/test/people/HUMAN_TEST_PEOPLE";
import { bindHumanTube } from "../../../internal/test/skin-rig/bindHumanTube";
import { createHumanCaptureTubeFigure } from "../../../internal/test/skin-rig/createHumanCaptureTubeFigure";
import { HUMAN_CAPTURE_SURVEYS } from "../HUMAN_CAPTURE_SURVEYS";
import { buildHumanCaptureSurvey } from "../buildHumanCaptureSurvey";
import { listHumanCaptureShots } from "../listHumanCaptureShots";
import { prepareHumanCapturePoses } from "../prepareHumanCapturePoses";
import { buildHumanOutfitMatrix } from "./buildHumanOutfitMatrix";
import { guardHumanOutfitMatrix } from "./guardHumanOutfitMatrix";

test("withholds the outfit survey when the wearer cannot supply the cut", () => {
  const figure = createHumanCaptureTubeFigure(bindHumanTube(false).skin);
  const shots = listHumanCaptureShots(HUMAN_CAPTURE_SURVEYS.outfit.list({
    prepared: figure.prepared,
    pose: prepareHumanCapturePoses(figure.prepared, figure.touch),
  }));
  try {
    assert.throws(() => buildHumanOutfitMatrix(
      figure, shots, { sex: "female", stature: 1650 }, "shirt", HUMAN_TEST_PEOPLE.averageWoman.params.head.circumference,
    ), /wearer|girths/u);
    assert.equal(figure.root.visible, false);
  } finally {
    figure.dispose();
  }
});

for (const count of [16, 32])
  test(`a diagnostic checks every outfit pose and camera across ${count} placements`, async (): Promise<void> => {
    const figure = createHumanCaptureTubeFigure(bindHumanTube(false).skin);
    const { scene, root, camera, instance } = figure;
    const pose = prepareHumanCapturePoses(figure.prepared, figure.touch);
    const actions = Array.from({ length: count }, (_, i) => ({
      ...pose(i % 2 ? "seated" : "neutral"), name: `placement ${i}`,
    }));
    const shots = listHumanCaptureShots([{
      actions, of: [{ name: "waist", joints: ["hips"], from: ["front", "right"] }],
    }]);
    const names = ["hoodie.trousers", "hoodie.hoodie"];
    const layers = names.map((name) => {
      const layer = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }));
      layer.name = name;
      instance.model.object.add(layer);
      return layer;
    });
    const extra = ["torso", "left leg", "right leg"].map((name) => ({ name }));
    let updates: number = 0;
    let released: number = 0;
    let failed: boolean = true;
    const stages: string[] = [];
    const matrix = guardHumanOutfitMatrix({
      ...figure,
      phase(stage: string): void {
        assert.equal(root.visible, false);
        stages.push(stage);
      },
    }, "hoodie", {
      update(): IAutoMovieGarmentStretchFit.IReport {
        assert.equal(root.visible, false);
        stages.push("update");
        ++updates;
        return {
          success: true,
          regions: ["chest", "pelvis", ...extra.map(({ name }) => name)].map((name) => ({
            name, success: true, required: 1, unresolved: 0, reason: null,
            uncovered: failed && name === "right leg" ? 1 : 0,
          })),
        };
      },
      dispose(): void {
        ++released;
        for (const layer of layers) {
          layer.removeFromParent();
          layer.geometry.dispose();
          layer.material.dispose();
        }
      },
    }, names, extra, (covered) => {
      assert.equal(root.visible, false);
      const survey = buildHumanCaptureSurvey(covered, shots);
      return { ...survey, dispose(): void {
        ++released;
        survey.dispose();
      } };
    });
    const top = layers[1]!;
    const inspect = (): void => scene.onBeforeRender(
      { clippingPlanes: [] } as unknown as THREE.WebGLRenderer,
      scene, camera, top.geometry, top.material, root,
    );
    try {
      assert.equal(matrix.frames, shots);
      assert.equal(shots.length, 2 * count);
      assert.throws(inspect, /unplaced outfit/u);
      for (let i: number = 0; i < count; ++i) {
        const placement = `check hoodie coverage at placement ${i}`;
        failed = true;
        await assert.rejects(matrix.seek(2 * i), /right leg/u);
        assert.equal(root.visible, false);
        assert.deepEqual(stages.splice(0), [placement, "update"]);
        failed = false;
        await matrix.seek(2 * i);
        inspect();
        assert.equal(root.visible, true);
        top.material.transparent = true;
        assert.throws(inspect, /opaque/u);
        assert.equal(root.visible, false);
        top.material.transparent = false;
        await matrix.seek(2 * i + 1);
        inspect();
        assert.equal(root.visible, true);
        assert.deepEqual(stages.splice(0), [placement, "update"]);
      }
      assert.equal(updates, 2 * count);
    } finally {
      matrix.dispose();
      matrix.dispose();
    }
    assert.equal(released, 2);
    assert.equal(root.visible, false);
  });
