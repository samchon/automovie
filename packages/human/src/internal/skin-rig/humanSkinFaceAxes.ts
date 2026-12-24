import type {
  AutoMovieVector3Tuple,
  IAutoMovieJointAxes,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanJawRig } from "./IHumanJawRig";

export function humanSkinFaceAxes(
  jaw: IHumanJawRig,
): Record<"jaw" | "leftEye" | "rightEye", IAutoMovieJointAxes> {
  function direction(
    v: AutoMovieVector3Tuple,
    sign: number,
  ): IAutoMovieVector3 {
    return { x: sign * v[0], y: sign * v[1], z: sign * v[2] };
  }
  const jawAxes: IAutoMovieJointAxes = jaw.registration
    ? {
        flexion: direction(jaw.registration.axes[2], -1),
        abduction: direction(jaw.registration.axes[1], -1),
        twist: direction(jaw.registration.axes[0], 1),
      }
    : {
        flexion: { x: 0, y: 0, z: -1 },
        abduction: { x: 0, y: -1, z: 0 },
        twist: { x: 1, y: 0, z: 0 },
      };
  // The eye turns down by flexion and toward the model's left by twist, as
  // the engine's gaze channels turn it; its roll about the line of sight is
  // closed, as Listing's law holds it (Source: von Helmholtz, Handbuch der
  // physiologischen Optik, 1867, section 27).
  const eyeAxes: IAutoMovieJointAxes = {
    flexion: { x: 0, y: 0, z: -1 },
    abduction: { x: 1, y: 0, z: 0 },
    twist: { x: 0, y: 1, z: 0 },
  };
  return { jaw: jawAxes, leftEye: eyeAxes, rightEye: eyeAxes };
}
