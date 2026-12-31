import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieStagingAddress,
  IAutoMovieStagingCycle,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import type { IReadingCycle } from "./IReadingCycle";
import type { IReadingExclusion } from "./IReadingExclusion";
import type { IReadingPart } from "./IReadingPart";
import type { IReadingScope } from "./IReadingScope";

/** One occurrence of a declared statement. */
export interface IReadingEntry {
  /** The declaration for this occurrence, with its whole turns counted and any conditional interval selected before binding. */
  node: IAutoMovieStagingStatement;

  /** Its place in the staging. */
  readonly segments: AutoMovieGeometryRigReadingOperations.ReadingPath;

  /** Its ids and passes. */
  readonly address: IAutoMovieStagingAddress;

  /** Name of the shared input within its group or cycle member. */
  readonly shared?: string;

  /** Where its names are looked up. */
  readonly scope: IReadingScope;

  /** Share of a period by which it runs later than the pass around it. */
  readonly phase: number;

  /** Symmetries through which it is read, the outer ones last. */
  readonly symmetries: readonly IAutoMovieStagingCycle.ISymmetry[];

  /**
   * Its number among the resolved statements, -1 for a group, a cycle or a choice. The parts of
   * an earlier relation move it up before anything is read.
   */
  number: number;

  /** The times in which its relation does not hold, one by one. Absent for a statement without `except`. */
  exclusions?: readonly IReadingExclusion[];

  /** The part of a relation that it stands for. Absent for whatever no exclusion cuts. */
  part?: IReadingPart;

  /** Number of the moment that it owns: that of an instant, or the end of a choice. -1 for none. */
  readonly moment: number;

  /**
   * The scopes of what it holds: one of a group, one for each pass of a cycle and for the time on
   * either side of the passes, one of a taken group.
   */
  readonly inside: IReadingScope[];

  /**
   * Whether only times and poses can tell what it holds: a choice that a condition
   * decides, or a cycle until a moment. What is decided already is not open.
   */
  readonly open: boolean;

  /** Its passes, when it is a cycle. */
  cycle: IReadingCycle | null;
}
