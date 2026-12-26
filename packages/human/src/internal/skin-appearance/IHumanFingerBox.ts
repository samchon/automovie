import type { IHumanFingerJoint } from "./IHumanFingerJoint";

/** The joints of the fingers of one hand and the space that they reach. */
export interface IHumanFingerBox {
  readonly joints: readonly IHumanFingerJoint[];

  /** Whether a rest place, metres, may lie in the reach of a joint. */
  holds(x: number, y: number, z: number): boolean;
}
