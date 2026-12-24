import type { IAutoMovieJointAxes } from "@automovie/interface";

/**
 * An eye turns down by flexion and toward the person's left by twist. Its roll
 * about the line of sight is closed, as Listing's law holds it (von Helmholtz,
 * Handbuch der physiologischen Optik, 1867, section 27).
 */
const EYE: IAutoMovieJointAxes = {
  flexion: { x: 0, y: 0, z: -1 },
  abduction: { x: 1, y: 0, z: 0 },
  twist: { x: 0, y: 1, z: 0 },
};

/** Axes of the joints of the face in the head's frame: +X forward, +Y up, +Z right. */
export const HUMAN_SKIN_FACE_AXES: Readonly<Record<"jaw" | "leftEye" | "rightEye", IAutoMovieJointAxes>> = {
  jaw: {
    flexion: { x: 0, y: 0, z: -1 },
    abduction: { x: 0, y: -1, z: 0 },
    twist: { x: 1, y: 0, z: 0 },
  },
  leftEye: EYE,
  rightEye: EYE,
};
