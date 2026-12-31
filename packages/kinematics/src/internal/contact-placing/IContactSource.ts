import type { AutoMovieKinematicsContactPlacing } from "../../services/AutoMovieKinematicsContactPlacing";
import type { IMovementSource } from "../mass-movement/IMovementSource";
import type { findPieces } from "../pose-joining/findPieces";
import type { IPlacedLinks } from "./IPlacedLinks";
import type { readOutline } from "./readOutline";

/** What one request places its contacts from. */
export interface IContactSource
  extends AutoMovieKinematicsContactPlacing.IProps, Pick<IMovementSource, "weigh"> {
  /** Prepared on the first placement and shared with recursively placed holders. */
  readonly lookup?: () => ReturnType<typeof findPieces.prepare>;
  readonly outline?: readOutline.Reader;
  readonly placements?: Map<string, IPlacedLinks>;
}
