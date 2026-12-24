import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IMeasureBounds } from "../motion-measuring/IMeasureBounds";

/** Which part of a statement is compared with a movement. */
export interface IStatementLook {
  /** Number of the statement. */
  readonly number: number;

  /** Where the frame of a path or of an addition has to be, or `null` for a statement that compares two frames. */
  readonly wanted: AutoMovieKinematicsBaseChecking.IWanted | null;

  /** The ranges that it asks for, by the name of the direction, or by `null` for a measure. */
  readonly bounds: ReadonlyMap<string | null, IMeasureBounds>;
}
