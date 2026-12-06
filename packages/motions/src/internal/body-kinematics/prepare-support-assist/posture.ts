import type {
  IAutoMovieMotionMeetingRole,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * A role's actual entry or its neutral stance when no full posture was
 * supplied.
 */
export function posture(
  role: IAutoMovieMotionMeetingRole,
): IAutoMovieMotionHumanPosture {
  return (
    role.entry?.posture ?? {
      ...role.posture,
      pitch: 0,
      roll: 0,
      joints: {},
      limbs: {},
    }
  );
}
