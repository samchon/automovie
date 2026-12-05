import { humanPelvicShareTilt } from "./humanPelvicShareTilt";

/**
 * Read the hip joint's own flexion in degrees when the other thigh is down.
 * Positive clinical flexion loses the corresponding pelvis share. Extension
 * is carried through.
 */
export function humanPelvicShareJoint(flexion: number): number {
  return flexion > 0 ? flexion - humanPelvicShareTilt(flexion, 0) : flexion;
}
