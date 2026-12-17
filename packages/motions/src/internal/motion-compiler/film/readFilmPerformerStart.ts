import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { create as humanFormationPrepare } from "../../ensemble/human-formation/create";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";

/**
 * Read where a film's performer starts: its declared place, or its formation
 * slot read at the film's first second.
 *
 * @param performers The film's performers.
 * @returns A reader of one performer's starting root, world metres, or a
 *   finding naming an unknown performer or an unavailable slot.
 */
export function readFilmPerformerStart(
  performers: IAutoMovieMotionHumanPerformance.IInput["performers"],
): (subject: string) => IAutoMovieResult<IAutoMovieVector3, IAutoMovieMotionError, null> {
  return (subject: string) => {
    const performer: (typeof performers)[number] | undefined = performers.find(
      (candidate: (typeof performers)[number]): boolean =>
        candidate.subject === subject,
    );
    if (performer === undefined)
      return refuseHumanMotion({
        kind: "participant",
        axis: "entity",
        value: subject,
        feasible: {
          kind: "alternatives",
          values: performers.map(
            (candidate: (typeof performers)[number]): string => candidate.subject,
          ),
        },
        reason: "the film casts no performer with this subject",
        fix: "name a performer the film casts",
      });
    if ("at" in performer) return { success: true, value: performer.at };
    const formation: ReturnType<typeof humanFormationPrepare> = humanFormationPrepare(
      performer.station.formation,
    );
    if (!formation.success)
      return { success: false, value: null, errors: formation.errors };
    const slot: ReturnType<typeof formation.value.slot> = formation.value.slot(
      performer.station.slot,
    );
    if (!slot.success) return slot;
    return { success: true, value: slot.value(0).at };
  };
}
