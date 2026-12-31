import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieNumberTable,
  IAutoMovieResolvedDuration,
  IAutoMovieResolvedMoment,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStatement,
  IAutoMovieStaging,
  IAutoMovieStagingAddress,
} from "@automovie/interface";

import type { AutoMovieKinematicsStagingReading } from "../../services/AutoMovieKinematicsStagingReading";
import type { IFrameNames } from "./IFrameNames";
import type { IReadingDecisions } from "./IReadingDecisions";
import type { IReadingEntry } from "./IReadingEntry";
import type { IReadingOrder } from "./IReadingOrder";
import type { IReadingScope } from "./IReadingScope";
import type { PlainFrame } from "./PlainFrame";

/** A staging while it is read. */
export interface IReading {
  /** Private to this reading and all the groups it tries. */
  readonly onOccurrence?: () => void;
  readonly debit?: AutoMovieKinematicsStagingReading.Debit;

  /** The staging as it was declared. */
  readonly staging: IAutoMovieStaging;

  /** What was found. */
  readonly report: AutoMovieGeometryRigReadingOperations.IReadingReport;

  /** The number of each body by its id. */
  readonly bodies: ReadonlyMap<string, number>;

  /** The rig of each body, `null` for a refused one. */
  readonly rigs: readonly (IAutoMovieResolvedRig | null)[];

  /** The numbered names of each rig that was needed so far. */
  readonly layouts: Map<number, AutoMovieGeometryRigReadingOperations.IRigLayout>;

  /** The frames at rest of each rig that was needed so far, seven numbers for each link. */
  readonly rests: Map<number, Float64Array>;

  /** The place of each goal, way and list of keys among them, by its path in the text. */
  readonly ordinals: ReadonlyMap<string, number>;

  /** The values of manners that some number has read. */
  readonly usedValues: Set<string>;

  /** The scope of the staging. */
  readonly top: IReadingScope;

  /** All occurrences in the order of the text and then by pass. */
  readonly entries: IReadingEntry[];

  /** Passes already opened in this reading, including trials of undecided groups. */
  expansion?: { passes: number };

  /** Those of them that have a number, each at its own. */
  readonly numbered: IReadingEntry[];

  /** Member numbers in declaration order for each enclosing group or cycle. */
  members?: { readonly size: number; readonly groups: ReadonlyMap<IReadingEntry, readonly IReadingEntry[]> };

  /** Fixed body references shared by occurrences of the same declaration. */
  frames?: IFrameNames["fixed"];

  /** Those of them that are manners, because most statements ask for these alone. */
  readonly manners: IReadingEntry[];

  /** The moments so far. */
  readonly moments: IAutoMovieResolvedMoment[];

  /** The bounds between them so far. */
  readonly durations: IAutoMovieResolvedDuration[];

  /** The moments of the keys of one coordinate as they are listed, for each statement that has keys. */
  readonly tracks: {
    readonly address: IAutoMovieStagingAddress;
    readonly moments: readonly number[];
    /** A path or interval already in its declared order, with its required ramp. */
    readonly ordered?: number;
  }[];

  /** From where to where each approach goes that names its begin, and how much later than there it sets out. */
  readonly approaches: { readonly address: IAutoMovieStagingAddress; readonly from: number; readonly to: number; readonly later: number }[];

  /** Numbers of the moments that an offset, a share or a called off group made, by what made them. */
  readonly derived: Map<string, number>;

  /** The moment from which each moment with an offset is counted. */
  readonly bases: Map<number, number>;

  /** The moment that the author named for each moment that a called off statement or a late choice owns. */
  readonly named: Map<number, number>;

  /** What times and poses have decided so far. */
  readonly decisions: IReadingDecisions;

  /** The order of the moments that the text alone tells, once it was asked for. */
  order: IReadingOrder | null;

  /** Whether only numbers that the text writes out have a value, as for that order. */
  readonly textual?: true;

  /** What the numbers inside moments, frames and rotations gave, by their occurrence and place. */
  operands?: Map<string, number>;

  /** Named inputs of a group or member occurrence, before each reader applies its own symmetry. */
  shared?: Map<string, {
    readonly source: unknown;
    readonly value: number | PlainFrame;
  }>;

  /** Other nearest values of interpolated offsets by occurrence and moment field. */
  offsetTies?: Map<string, number>;

  /** The edges whose moments are being looked for, to see one that needs itself. */
  readonly open: string[];

  /** O(1) membership mirror of `open` for cycle checks. */
  openSet?: Set<string>;

  /** Edges whose closing witness depends on which other edge was visited first. */
  cycleMembers?: Set<string>;

  /** Pure resolved edge moments per occurrence and slot for this reading. */
  resolvedEdges?: Map<IReadingEntry, Map<string, number>>;

  /** Cached rows per authored number table for this reading so getters run once. */
  tableRows?: Map<IAutoMovieNumberTable, {
    readonly rows: IAutoMovieNumberTable["rows"];
    positions?: readonly number[];
  }>;

  /** Resolved target entries per manner with `of`, or `null` when `of` is absent. */
  mannerTargets?: Map<IReadingEntry, readonly IReadingEntry[] | null>;

  /** Single candidates to check against the bounds after their operands are known. */
  pendingManners?: Map<IReadingEntry, Set<IReadingEntry>>;

  /** Whether the staging was read before, so that no new moment can be made. */
  readonly closed: boolean;

  /** What that reading found for each of the numbered statements. Absent, nothing was read before. */
  resolved?: readonly IAutoMovieResolvedStatement[];
}
