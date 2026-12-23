import type { IAutoMoviePose } from "../../pose/IAutoMoviePose";
import type { IAutoMovieResolvedBone } from "../../pose/IAutoMovieResolvedBone";
import type { IAutoMovieMotionHumanBody } from "../human/body/IAutoMovieMotionHumanBody";
import type { IAutoMovieMotionHumanSkill } from "../human/performance/IAutoMovieMotionHumanSkill";
import type { IAutoMovieMotionHumanPosture } from "../human/posture/IAutoMovieMotionHumanPosture";

/**
 * A participating performer's named role and resolved body frame for meeting
 * negotiation. The borrowed bones expose world placement without allowing the
 * meeting to replace the rig.
 *
 * @todo Waits for the engine to report the begin, end and impact of any
 *   constraint. Then a declaration with its arguments, or a schedule over
 *   resources, replaces this type.
 */
export interface IAutoMovieMotionMeetingRole {
  /** The role's name within the kind (`giver`, `attacker`). */
  name: string;

  /** The performer's subject id. */
  subject: string;

  /** The performer's body. */
  body: IAutoMovieMotionHumanBody;

  /** Where the performer stands. */
  posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw">;

  /** The performer's world bones there. */
  bones: readonly (Pick<IAutoMovieResolvedBone, "worldPosition" | "worldRotation"> | undefined)[];

  /**
   * The film second the performer's own part of the meeting starts, seconds,
   * from which its approach runs; the meeting's start
   * (`IAutoMovieMotionMeeting.IOfContext.start`) when absent. Partners whose
   * earlier actions end at different seconds set out at different seconds, and
   * the contact waits for the later arrival.
   */
  start?: number;

  /**
   * Whether a seat bears the performer then, so a reach may lean the trunk over
   * the seat; standing when absent.
   */
  seated?: boolean;

  /**
   * The performer's posture and pose there, which a role's timing reads its
   * arm's own reach on; a timing that needs no arm reads
   * none.
   */
  entry?: IAutoMovieMotionMeetingRole.IEntry;

  /**
   * The performer's resolved skill for the meeting's action family, which a
   * kind's timing reads its approach at (`AutoMovieMotionHumanMeeting.kinds()`);
   * a timing that reads no skill needs none.
   */
  skill?: IAutoMovieMotionHumanSkill;
}

/** Named shapes of `IAutoMovieMotionMeetingRole`. */
export namespace IAutoMovieMotionMeetingRole {
  /** The `entry` of `IAutoMovieMotionMeetingRole`. */
  export interface IEntry {
    /** The performer's posture where the meeting starts. */
    posture: IAutoMovieMotionHumanPosture;

    /** The resolved pose of that posture. */
    pose: IAutoMoviePose;
  }
}
