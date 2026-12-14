import type * as THREE from "three";

/** Fixed world-space framing for a comparison, in metres. */
export interface IHumanCaptureFraming {
  centre: THREE.Vector3;
  distance: number;
}
