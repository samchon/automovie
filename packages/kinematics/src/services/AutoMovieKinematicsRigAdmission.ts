import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieStagingResult,
} from "@automovie/interface";

/** Admit a rig before anything reads it. */
export namespace AutoMovieKinematicsRigAdmission {
  /** What is asked. */
  export interface IProps {
    /** The rig as it was declared. */
    readonly rig: IAutoMovieRig;
  }

  /**
   * Check a rig and put numbers in place of its names.
   *
   * Every rule that concerns one rig alone is checked here and nowhere later: a
   * single root and a tree of joints, ids that are unique in their namespace,
   * names that exist, unit directions, ranges that enclose the rest value,
   * masses that some matter can have, outlines that do not cross themselves,
   * couplings
   * that some pose can meet, and shares that sum to 1. All broken
   * rules are returned together, in the order of the rig, each with the field
   * and the value that breaks it.
   *
   * An absent value is no error. It stays absent, and the solve that needs it
   * refuses with its name. `mass` is `null` as soon as one link does not state
   * its own.
   *
   * The result depends on the content of the rig alone. Equal rigs give equal
   * digests, wherever they were written. The cost grows with the links, the
   * coordinates and the points of loose parts.
   */
  export function admit(props: IProps): IAutoMovieStagingResult<IAutoMovieResolvedRig> {
    // @todo Order the links from the root outward, number coordinates, sites and
    // loose parts, and check every rule named above. All later services need it,
    // because they read numbers and never names.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsRigAdmission.admit", props);
  }
}
