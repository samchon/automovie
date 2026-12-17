import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieAffordance } from "../IAutoMovieAffordance";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";

/**
 * A place something touches: a seat, a grip, a ledge, a top others stand on.
 *
 * The site follows the joint that carries the part its anchor names, unless
 * `rides` states another.
 *
 * @template Id The model's joint and site ids.
 */
export interface IAutoMovieModelSite<
  Id extends string = string,
> extends Omit<
  IAutoMovieAffordance<Id>,
  | "kind"
  | "frame"
  | "extent"
  | "parts"
  | "rides"
  | "travel"
  | "reverse"
  | "follows"
> {
  /** What the place is for. */
  kind:
    | "stack-top"
    | "handle"
    | "socket"
    | "hook"
    | "seat"
    | "surface"
    | "bar"
    | "ledge"
    | "stirrup"
    | "rein"
    | "aperture"
    | "circular-aperture";

  /** The site's frame at rest. */
  at: IAutoMovieModelAnchor;

  /**
   * Support outline of a `stack-top` in the site's XZ plane, metres. Absent, the
   * face of the anchor's part that the site lies on gives it.
   *
   * @minItems 3
   */
  extent?: readonly IAutoMovieVector3[];

  /** The joint that carries the site, or `null` for none; derived when absent. */
  rides?: Id | null;
}
