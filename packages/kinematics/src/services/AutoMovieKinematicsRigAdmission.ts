import type {
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { admitRig } from "../internal/staging-reading/admitRig";
import { namedParts } from "../internal/staging-reading/namedParts";

/** Admit a rig before anything reads it. */
export namespace AutoMovieKinematicsRigAdmission {
  /** What is asked. */
  export interface IProps {
    /** The rig as it was declared. */
    readonly rig: IAutoMovieRig;

    /**
     * Ids of the links and joints that a staging names, as {@link named} lists them. The links
     * that only follow are then left out of the rig, except for these and their leaders.
     * Absent, every link stays.
     */
    readonly keep?: readonly string[];
  }

  /**
   * Prepare to list the links and joints of a rig that a staging names anywhere, by their ids in order.
   *
   * @param staging The staging as it was declared. It is read once, however many rigs are asked.
   * @returns Lists those of a rig as it was declared.
   */
  export function named(
    staging: IAutoMovieStaging,
  ): (
    rig: IAutoMovieRig,
  ) => readonly string[] {
    return namedParts(staging);
  }

  /**
   * Check a rig, mend what is wrong and put numbers in place of its names.
   *
   * Every rule that concerns one rig alone is checked here and nowhere later: a
   * single root and a tree of joints, ids that are unique in their namespace,
   * names that exist, unit directions, ranges that enclose the rest value,
   * masses that some matter can have, outlines that do not cross themselves,
   * couplings that some pose can meet, shares that sum to 1, and keypoint
   * pictures whose points and shapes have a place. All broken rules are
   * returned together, in the order of the rig, each with the field and the
   * value that breaks it and with what is read in its place.
   *
   * What is wrong is mended by the least change. A number goes to the nearest one
   * of its range, a direction to the length 1, and bounds in the wrong order are
   * exchanged. An optional field that cannot be read is left out, a mass that is
   * negative is unknown, a surface becomes a point, a joint without a direction is
   * rigid, and at last the part that holds the fault goes. Every link stays where
   * the joints can be made a tree: one that no joint leads to is fixed to the root.
   * The value is the rig so mended, and its text is the `rig` of the value. It is
   * `null` only for a rig without a link.
   *
   * An absent value is no error. It stays absent, and the solve that needs it
   * tells so. `mass` is `null` as soon as one link does not state its own.
   *
   * With `keep`, a link without a solid, a mass or a use, whose joint only follows others and
   * which carries nothing that stays, is left out with its joint and its couplings. A solve
   * then opens and a motion stores what the body can decide, however many links its drives
   * have. `whole` holds the rig with all of them, and whoever reads where links are places
   * them from their leaders.
   *
   * The result depends on the content of the rig and on `keep`. Equal rigs give equal
   * digests, wherever they were written. The cost grows with the links, the
   * coordinates and the points of loose parts. A rig with faults is read again
   * after each round of them.
   */
  export function admit(
    props: IProps,
  ): IAutoMovieStagingResult<IAutoMovieResolvedRig, IAutoMovieResolvedRig | null> {
    return admitRig(props.rig, props.keep);
  }

  /** Project a clean admission onto the links a staging names, retaining the full rig for readers. */
  export function project(
    admitted: IAutoMovieResolvedRig,
    keep: readonly string[],
  ): IAutoMovieStagingResult<IAutoMovieResolvedRig, IAutoMovieResolvedRig | null> {
    return admitRig(admitted.rig, keep, admitted);
  }
}
