import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffector as Effector,
} from "@automovie/interface";

import { handSite } from "./handSite";

/** The measured body region or socket that a declared contact effector names. */
export function effectorSite(effector: Effector, side?: AutoMovieHumanSide): string | undefined {
  if (effector.type === "held" || effector.type === "implied" || effector.type === "worn") return undefined;
  if (effector.type === "hand") return handSite(effector.side, effector.surface);
  if (effector.type === "head") return effector.point === "back" ? "headBack" : effector.point ?? "forehead";
  if (effector.type === "pelvis")
    return effector.point === "leftHip" ? "hipLeft" : effector.point === "rightHip" ? "hipRight" : "seat";
  if (effector.type === "chest") return "sternum";
  if (effector.type === "back") return "upperBack";
  const suffix = (effector.side ?? side) === "left" ? "Left" : "Right";
  return (effector.type === "foot" ? effector.point ?? "sole" : effector.type) + suffix;
}
