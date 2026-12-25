import type * as THREE from "three";

/** Where a camera looks and from how far, in metres of the world. */
export interface IHumanCaptureFraming {
  readonly centre: THREE.Vector3;

  /** Distance at which the lens shows what is asked. */
  readonly distance: number;

  /** Distance at which the camera stands and zooms instead. Absent, it stands at `distance`. */
  readonly overview?: number;
}
