import * as THREE from "three";

import type { IHumanCaptureBodyView } from "./IHumanCaptureBodyView";

/**
 * Zoom a regional view from the whole-figure distance.
 *
 * A lens just beyond the near limit can magnify a foreground foot
 * until it fills a shoulder view. Keep the whole-figure vantage and
 * change the field angle instead. The half width at the focus plane
 * is distance times the half-angle tangent. Preserve that product
 * and restore the original angle when switching back to a wide view.
 *
 * The perspective fit follows VTK 318b4a35 vtkRenderer::ResetCamera
 * and Three r187 PerspectiveCamera.updateProjectionMatrix.
 *
 * @param camera Shared square perspective camera.
 * @returns Placement that zooms when given `overview`, the whole-figure
 *   distance, and draws a wide view at the original angle otherwise.
 */
export function prepareHumanCaptureCamera(
  camera: THREE.PerspectiveCamera,
): (
  aim: THREE.Vector3,
  distance: number,
  view: IHumanCaptureBodyView,
  overview?: number,
) => void {
  const base: number = camera.fov;
  let tangent: number | undefined;
  return function place(
    aim: THREE.Vector3,
    distance: number,
    view: IHumanCaptureBodyView,
    overview?: number,
  ): void {
    let field: number = base;
    let range: number = distance;
    if (overview !== undefined && overview > distance) {
      range = overview;
      tangent ??= Math.tan(base * Math.PI / 360);
      field = Math.atan(tangent * distance / range) * 360 / Math.PI;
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
