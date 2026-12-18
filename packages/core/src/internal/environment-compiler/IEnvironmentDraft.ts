import type { IAutoMovieTransform } from "@automovie/interface";

import type { IEnvironmentAnchorReference } from "./IEnvironmentAnchorReference";
import type { IEnvironmentFootprint } from "./IEnvironmentFootprint";
import type { IEnvironmentRoom } from "./IEnvironmentRoom";
import type { IEnvironmentScope } from "./IEnvironmentScope";
import type { IEnvironmentStep } from "./IEnvironmentStep";

/**
 * A content computed in its own frame, as far as no other entry and no place
 * changes it. Entries with equal contents share one draft, so it holds no name
 * of any entry.
 */
export interface IEnvironmentDraft {
  /**
   * Frames in the content's space by anchor name. The compiler places them in the
   * world and publishes them, and a `by` names one of these.
   */
  readonly anchors: ReadonlyMap<string, IAutoMovieTransform>;

  /**
   * The anchor of another entry that the content stands on by itself, such as the
   * room it furnishes. Its entry then states no place.
   */
  readonly on?: IEnvironmentAnchorReference;

  /** Its plan in the content's space, when others can level ground beneath it. */
  readonly footprint?: IEnvironmentFootprint;

  /** Its rooms by the name of their anchor, when others can furnish them. */
  readonly rooms?: ReadonlyMap<string, IEnvironmentRoom>;

  /**
   * The results that depend on the entry, its place or other entries: its `form`,
   * and an `anchor` for each frame that another entry decides.
   *
   * The compiler itself makes the `anchor` of the entry, those of `anchors`, the
   * `footprint` and the `room` results. A content that places itself makes its own
   * `anchor:<entry>`, and its entry then states no place.
   */
  readonly expand: (scope: IEnvironmentScope) => readonly IEnvironmentStep[];
}
