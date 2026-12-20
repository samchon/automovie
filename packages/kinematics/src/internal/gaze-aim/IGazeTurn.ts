/*
 * One eye's gaze turn in clinical degrees: flexion positive down, twist
 * positive toward the model's own left.
 */
export interface IGazeTurn {
  bone: "leftEye" | "rightEye";
  flexion: number;
  twist: number;
}
