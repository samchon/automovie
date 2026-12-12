import * as THREE from "three";

import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import type { IHumanCaptureBodyView } from "./IHumanCaptureBodyView";

/**
 * Keep the near plane outside the figure when looking along a limb.
 *
 * The support corner of the posed box gives the nearest depth for this
 * view. Move the camera back only if the near plane would cut that box.
 * At distance D the half field at the joint is D tan(fov / 2). Keep that
 * product fixed so backing out of a leg does not shrink the joint.
 *
 * The perspective fit follows VTK 318b4a35 vtkRenderer::ResetCamera
 * and Three r187 PerspectiveCamera.updateProjectionMatrix.
 */
export function prepareHumanCaptureCamera(
  camera: THREE.PerspectiveCamera,
  root: THREE.Group,
): (
  aim: THREE.Vector3,
  distance: number,
  view: IHumanCaptureBodyView,
  closeup?: IHumanCaptureAction,
) => void {
  const base: number = camera.fov;
  let bounds: THREE.Box3 | undefined;
  let tangent: number | undefined;
  let measured: IHumanCaptureAction | undefined;
  return function place(
    aim: THREE.Vector3,
    distance: number,
    view: IHumanCaptureBodyView,
    closeup?: IHumanCaptureAction,
  ): void {
    let field: number = base;
    let range: number = distance;
    if (closeup !== undefined) {
      bounds ??= new THREE.Box3();
      if (measured !== closeup) {
        bounds.setFromObject(root);
        measured = closeup;
      }
      const { min, max }: THREE.Box3 = bounds;
      const [x, y, z] = view.direction;
      const support: number =
        x * ((x < 0 ? min.x : max.x) - aim.x) +
        y * ((y < 0 ? min.y : max.y) - aim.y) +
        z * ((z < 0 ? min.z : max.z) - aim.z);
      const exterior: number = support + camera.near;
      if (exterior > distance) {
        range = exterior;
        tangent ??= Math.tan(base * Math.PI / 360);
        field = Math.atan(tangent * distance / range) * 360 / Math.PI;
      }
    }
    if (camera.fov !== field) {
      camera.fov = field;
      camera.updateProjectionMatrix();
    }
    camera.up.set(...view.up);
    camera.position.fromArray(view.direction).multiplyScalar(range).add(aim);
    camera.lookAt(aim);
    camera.updateMatrixWorld(true);
  };
}
