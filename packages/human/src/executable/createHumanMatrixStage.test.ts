import assert from "node:assert/strict";
import * as THREE from "three";
import { test } from "vitest";

import type { IHumanMatrixStage } from "./IHumanMatrixStage";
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
