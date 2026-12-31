import type { IAutoMovieCompilerNode } from "../../compiler/IAutoMovieCompilerNode";
import type { AutoMovieStagingRank } from "../term/AutoMovieStagingRank";
import type { IAutoMovieBodySet } from "../term/IAutoMovieBodySet";
import type { IAutoMovieStagingInterval } from "../term/IAutoMovieStagingInterval";
import type { IAutoMovieStagingMeetingLaw } from "./IAutoMovieStagingMeetingLaw";

/**
 * What two groups of solids do to each other where they meet.
 *
 * The author chooses it, and what happens in nature is one choice beside others.
 * Every part of the engine takes it from here: the movement of loose things, the
 * push of an impact, the search for a way, the proof of the distances and the
 * judgement. So a passage that is stated is nowhere refused or mended, and one
 * that nobody stated is a finding.
 *
 * It moves nothing by itself. Where two of these statements name the same two
 * solids at the same time, one with a `rank` counts over one without, and the
 * smaller rank over the greater. Two of one rank contradict each other, which is
 * a finding, and the law that restricts more counts. Of two without a rank the
 * later one in the staging counts. Without any, a
 * pair keeps the shared clearance, two parts of one body keep what their rig states,
 * a loose thing meets others as `solid`, and surfaces that a relation joins may touch
 * where it joins them. A stated law counts there too, so the depth of a hold is tested
 * when one names it.
 */
export interface IAutoMovieStagingMeeting extends IAutoMovieCompilerNode {
  /** The variant. */
  readonly type: "meeting";

  /** When it counts. */
  readonly during: IAutoMovieStagingInterval;

  /** One group. */
  readonly a: IAutoMovieBodySet;

  /** The other group. */
  readonly b: IAutoMovieBodySet;

  /** What happens. */
  readonly law: IAutoMovieStagingMeetingLaw;

  /** Its rank among meetings of the same solids. Absent, the author's order decides. */
  readonly rank?: AutoMovieStagingRank;
}
