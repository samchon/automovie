import { AutoMovieRenderPreparedModel, AutoMovieRenderSemanticMask } from "@automovie/render";
import assert from "node:assert/strict";
import * as THREE from "three";
import { test, vi } from "vitest";

import { bindHumanTube } from "../internal/test/skin-rig/bindHumanTube";
import type { IHumanMatrixStage } from "./IHumanMatrixStage";
import { buildExplicitModelScene } from "./buildExplicitModelScene";
import { createHumanMatrixStage } from "./createHumanMatrixStage";

test("a picture of the form is lit from above the camera, alike on both sides and without a shadow", (): void => {
  const { scene, camera, centre }: IHumanMatrixStage = createHumanMatrixStage("ball", ball(), { form: true });
  const lamps: THREE.DirectionalLight[] = lampsOf(scene);
  assert.equal(lamps.length, 1);
  const lamp: THREE.DirectionalLight = lamps[0]!;
  assert.equal(lamp.castShadow, false);
  // A fixed or named view draws through an inspection camera, which is not the stage's own.
  for (const view of [camera, new THREE.OrthographicCamera()]) for (const [x, y, z] of [[0, 0, 4], [-4, 0, 0], [3, 1, -2]] as const) {
    view.position.set(x, y, z).add(centre);
    view.lookAt(centre);
    scene.updateMatrixWorld(true);
    view.updateMatrixWorld(true);
    // three calls it at the start of each draw, before it reads the lights.
    scene.onBeforeRender(null as unknown as THREE.WebGLRenderer, scene, view, null as never, null as never, null as never);
    const toward: THREE.Vector3 = lamp.getWorldPosition(new THREE.Vector3())
      .sub(lamp.target.getWorldPosition(new THREE.Vector3())).normalize();
    const [right, up, back]: THREE.Vector3[] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    view.matrixWorld.extractBasis(right!, up!, back!);
    assert.ok(Math.abs(toward.dot(right!)) < 1e-9, "the lamp stands to one side");
    // Above the way of the camera, yet before the face and not over its crown.
    assert.ok(toward.dot(up!) > 0.5 && toward.dot(back!) > 0.5, "the lamp stands neither above nor before the face");
  }
});

test("a finished figure keeps its lamps when the camera moves, and its key casts a shadow", (): void => {
  const { scene, camera, centre }: IHumanMatrixStage = createHumanMatrixStage("ball", ball());
  const read = (): number[] => lampsOf(scene).flatMap((lamp) => lamp.getWorldPosition(new THREE.Vector3()).toArray());
  const before: number[] = read();
  camera.position.set(3, 1, -2).add(centre);
  camera.lookAt(centre);
  scene.updateMatrixWorld(true);
  assert.deepEqual(read(), before);
  assert.ok(lampsOf(scene).some(({ castShadow }) => castShadow));
});

function ball(): THREE.Mesh {
  return new THREE.Mesh(new THREE.SphereGeometry(1), new THREE.MeshLambertMaterial());
}

function lampsOf(scene: THREE.Scene): THREE.DirectionalLight[] {
  const found: THREE.DirectionalLight[] = [];
  scene.traverse((object: THREE.Object3D): void => {
    if (object instanceof THREE.DirectionalLight) found.push(object);
  });
  return found;
}

for (const count of [16, 32])
  test(`Release every explicit scene acquisition after stage mask or cleanup failure on ${count} models`, (): void => {
    const { model } = bindHumanTube(false).skin;
    const prepare = AutoMovieRenderPreparedModel.prepare;
    const mask = AutoMovieRenderSemanticMask.attach;
    const rejected = new Error("Rejected mask.");
    const cleanup = new Error("Failed instance cleanup.");
    const released: string[] = [];
    let fail: boolean = false;
    const factory = vi.spyOn(AutoMovieRenderPreparedModel, "prepare").mockImplementation((...args) => {
      const template = prepare(...args);
      const instantiate = template.instantiate.bind(template);
      const release = template.dispose.bind(template);
      vi.spyOn(template, "dispose").mockImplementation(() => {
        released.push("template");
        release();
      });
      vi.spyOn(template, "instantiate").mockImplementation((...options) => {
        const instance = instantiate(...options);
        const dispose = instance.dispose.bind(instance);
        vi.spyOn(instance, "dispose").mockImplementation(() => {
          released.push("instance");
          dispose();
          if (fail) throw cleanup;
        });
        return instance;
      });
      return template;
    });
    const masks = vi.spyOn(AutoMovieRenderSemanticMask, "attach").mockImplementation((...args) => {
      if (fail) throw rejected;
      return mask(...args);
    });
    try {
      const errors: unknown[] = [];
      for (let i: number = 0; i < count; ++i) {
        fail = true;
        try {
          buildExplicitModelScene(model).dispose();
        } catch (error) {
          errors.push(error instanceof AggregateError ? error.errors : error);
        }
        fail = false;
        const scene = buildExplicitModelScene(model);
        fail = true;
        assert.throws(() => scene.dispose(), (error: unknown) => error === cleanup);
        fail = false;
        buildExplicitModelScene(model).dispose();
      }
      assert.deepEqual(released, Array.from({ length: 3 * count }, () => ["instance", "template"]).flat());
      assert.deepEqual(errors, Array.from({ length: count }, () => [rejected, cleanup]));
    } finally {
      masks.mockRestore();
      factory.mockRestore();
    }
  });
