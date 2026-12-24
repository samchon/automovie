import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedMotion,
  IAutoMovieStagingAddress,
} from "@automovie/interface";

import { readGroupTiming } from "../internal/group-timing/readGroupTiming";

/** Find when a group of statements lasts in a finished motion. */
export namespace AutoMovieKinematicsGroupTiming {
  /** What is asked. */
  export interface IProps {
    /** The motion. */
    readonly motion: Pick<IAutoMovieStagedMotion, "instants" | "events">;

    /** The group, with one pass for each cycle around it. */
    readonly group: IAutoMovieStagingAddress;

    /**
     * Paths of the statements that hold until something else stops them. Their end is that
     * of the staging and tells nothing about the group.
     */
    readonly open: readonly IAutoMovieStagingAddress["path"][];
  }

  /**
   * Read when the group begins and ends, or `null` when nothing of it happened.
   *
   * A group has no events of its own. Its ends are the instants `begin` and `end` that
   * stand directly in it. Where one is missing or was not reached, the first second of a
   * begin, an instant or an impact below the group counts, and the last second of an end,
   * an instant or an impact. Where only one end is known, both are that second.
   *
   * All passes of a cycle inside the group belong to it. The cost grows with the instants
   * and the events.
   */
  export function read(props: IProps): IAutoMovieMotionInterval | null {
    return readGroupTiming(props);
  }
}
