import type { IAutoMovieCaptureInstant, IAutoMovieHumanPreparedSkin } from "@automovie/interface";
import type { IAutoMovieRenderDrawScene } from "@automovie/render";
import { createHash, type Hash } from "node:crypto";
import * as THREE from "three";

import { buildPreparedPoseMatrix } from "../../../executable/buildPreparedPoseMatrix";

/**
 * Sample one live capture at a time. Hash all draw buffers once and record
 * exact camera, transform and joint state after each seek. Three evaluates
 * representative vertices with morph and skin weights before projection.
 */
export async function samplePreparedCapture(
  skin: IAutoMovieHumanPreparedSkin,
  person: string,
  pose: string,
  seconds: readonly number[],
): Promise<readonly string[]> {
  const view: IAutoMovieRenderDrawScene = buildPreparedPoseMatrix(
    person, pose, skin, () => {},
  );
  try {
    const meshes: THREE.Mesh[] = [];
    const geometry: Hash = createHash("sha256");
    view.scene.traverse((object: THREE.Object3D): void => {
      if (!("isMesh" in object && object.isMesh === true)) return;
      const mesh: THREE.Mesh = object as THREE.Mesh;
      meshes.push(mesh);
      geometry.update(JSON.stringify([mesh.name, mesh.geometry.groups]));
      function attribute(
        name: string,
        value: THREE.BufferAttribute | THREE.InterleavedBufferAttribute,
      ): void {
        const array: THREE.TypedArray = value.array;
        geometry.update(JSON.stringify([
          name, array.constructor.name, array.length, value.itemSize, value.normalized,
        ]));
        geometry.update(array);
      }
      if (mesh.geometry.index !== null) attribute("index", mesh.geometry.index);
      for (const [name, value] of Object.entries(mesh.geometry.attributes))
        attribute(name, value);
      for (const [name, values] of Object.entries(mesh.geometry.morphAttributes))
        for (const value of values ?? []) attribute("morph." + name, value);
    });
    if (meshes.length === 0 || view.fps !== 1)
      throw new Error("Expected a one-frame-per-second skin capture");
    const frames: string[] = [geometry.digest("hex")];
    for (const time of seconds) {
      const instant: IAutoMovieCaptureInstant | undefined = view.instants?.[time];
      if (instant?.seconds !== time) throw new Error("Unavailable frame " + time);
      await view.seek(time);
      view.scene.updateMatrixWorld(true);
      view.camera.updateMatrixWorld(true);
      const witness: Hash = createHash("sha256");
      witness.update(JSON.stringify([instant, view.width, view.height]));
      function record(values: readonly number[]): void {
        if (!values.every(Number.isFinite)) throw new Error("Nonfinite frame " + time);
        witness.update(new Float64Array(values));
      }
      record(view.camera.matrixWorldInverse.elements);
      record(view.camera.projectionMatrix.elements);
      console.info(JSON.stringify({
        pose, time, instant, width: view.width, height: view.height,
        worldToView: view.camera.matrixWorldInverse.elements,
        projection: view.camera.projectionMatrix.elements,
      }));
      for (const mesh of meshes) {
        record(mesh.matrixWorld.elements);
        record(mesh.morphTargetInfluences ?? []);
        if ("isSkinnedMesh" in mesh && mesh.isSkinnedMesh === true) {
          const rig: THREE.SkinnedMesh = mesh as THREE.SkinnedMesh;
          rig.skeleton.update();
          record(rig.bindMatrix.elements);
          record(rig.bindMatrixInverse.elements);
          if (rig.skeleton.boneMatrices === null) throw new Error("Unbound skeleton");
          witness.update(rig.skeleton.boneMatrices);
        }
        const count: number = mesh.geometry.getAttribute("position").count;
        const point: THREE.Vector3 = new THREE.Vector3();
        for (const index of [0, Math.floor(count / 2), count - 1]) {
          mesh.getVertexPosition(index, point).applyMatrix4(mesh.matrixWorld);
          record(point.toArray());
          record(point.project(view.camera).toArray());
        }
      }
      frames.push(witness.digest("hex"));
    }
    return frames;
  } finally {
    view.dispose();
  }
}
