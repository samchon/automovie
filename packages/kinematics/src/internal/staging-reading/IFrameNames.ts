import type { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieFrameBody,
  IAutoMovieInstantReference,
  IAutoMovieResolvedFrame,
  IAutoMovieStagingAddress,
} from "@automovie/interface";

/** What the names in a frame mean. */
export interface IFrameNames {
  /** The occurrence that names the frame. A drawn deviation belongs to it. */
  readonly address: IAutoMovieStagingAddress;

  /** Successfully resolved names without a surface location, local to one reading. */
  readonly fixed?: (
    body: string, frame: string | undefined, read: () => IAutoMovieResolvedFrame | null,
    surface?: IAutoMovieFrameBody["surface"],
  ) => IAutoMovieResolvedFrame | null;

  /** The number of each body by its id. */
  readonly bodies: ReadonlyMap<string, number>;

  /** The numbered names of a body's rig, or `null` when it was refused. */
  readonly layoutOf: (body: number) => AutoMovieGeometryRigReadingOperations.IRigLayout | null;

  /** The number of a moment, -1 with the fault in the report. */
  readonly momentOf: (
    moment: IAutoMovieInstantReference,
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  ) => number;

  /** The numbers of the statements that ids of statements and groups mean. */
  readonly statementsOf: (
    ids: readonly string[],
    segments: AutoMovieGeometryRigReadingOperations.ReadingPath,
  ) => readonly number[];
}
