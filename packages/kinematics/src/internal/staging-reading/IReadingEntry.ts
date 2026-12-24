import type { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  IAutoMovieStagingAddress,
  IAutoMovieStagingCycle,
  IAutoMovieStagingStatement,
} from "@automovie/interface";

import type { IReadingCycle } from "./IReadingCycle";
import type { IReadingScope } from "./IReadingScope";

/** One occurrence of a declared statement. */
export interface IReadingEntry {
  /** The statement as it was declared. */
  readonly node: IAutoMovieStagingStatement;

  /** Its place in the staging. */
  readonly segments: Reading.ReadingPath;

  /** Its ids and passes. */
  readonly address: IAutoMovieStagingAddress;

  /** Where its names are looked up. */
  readonly scope: IReadingScope;

  /** Share of a period by which it runs later than the pass around it. */
  readonly phase: number;

  /** Symmetries through which it is read, the outer ones last. */
  readonly symmetries: readonly IAutoMovieStagingCycle.ISymmetry[];

  /** Its number among the resolved statements, -1 for a group, a cycle or a choice. */
  readonly number: number;

  /** Number of the moment that it owns: that of an instant, or the end of a choice. -1 for none. */
  readonly moment: number;

  /** The scopes of what it holds: one of a group, one for each pass of a cycle, one of a taken group. */
  readonly inside: IReadingScope[];

  /**
   * Whether only times and poses can tell what it holds: a choice that a condition
   * decides, or a cycle until a moment. What is decided already is not open.
   */
  readonly open: boolean;

  /** Its passes, when it is a cycle. */
  cycle: IReadingCycle | null;
}
