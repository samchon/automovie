import type * as THREE from "three";

/** What one bone moves of the body at rest, in metres of the figure's own frame. */
export interface IHumanCaptureBone {
  /** Its joint. */
  readonly joint: THREE.Vector3;

  /** Corners of the box about the skin that follows it more than any other bone, along its own axes. */
  readonly corners: readonly THREE.Vector3[];

  /** Radius about the joint of the skin that it and its parent both move. */
  readonly fold: number;
}
