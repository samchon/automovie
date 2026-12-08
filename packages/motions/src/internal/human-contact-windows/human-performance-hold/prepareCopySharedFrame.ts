import type {
  IAutoMovieMotionHumanSharedCarry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { refuseHumanSharedCarry } from "../../assisted-transitions/refuseHumanSharedCarry";

/** A fresh reader result cannot change the stored settled frame. */
export function prepareCopySharedFrame(
  episode: IAutoMovieMotionHumanSharedCarry.IPreparedEpisode,
): (t: number) => IAutoMovieRigidTransform {
  return (t: number): IAutoMovieRigidTransform => {
    const { position, rotation } = episode.frame(t);
    if (
      Math.abs(Math.hypot(rotation.x, rotation.y, rotation.z, rotation.w) - 1) >
      1e-8
    )
      refuseHumanSharedCarry(episode, "supply a unit rotation");
    return { position: { ...position }, rotation: { ...rotation } };
  };
}
