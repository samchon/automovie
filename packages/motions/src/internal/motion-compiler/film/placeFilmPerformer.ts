import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieResult,
} from "@automovie/interface";

import { create } from "../../ensemble/human-formation/create";

/** Read the slot's position and heading together at the film's first second. */
export function placeFilmPerformer(
  performer: IAutoMovieMotionHumanPerformance.IInput["performers"][number],
): IAutoMovieResult<IAutoMovieMotionHumanPerformer, IAutoMovieMotionError, null> {
  if ("at" in performer) return { success: true, value: performer };
  const { station, ...person } = performer;
  const formation = create(station.formation);
  if (!formation.success) return { ...formation, value: null };
  const slot = formation.value.slot(station.slot);
  if (!slot.success) return slot;
  const { at, heading } = slot.value(0);
  return { ...slot, value: { ...person, at, yaw: heading } };
}
