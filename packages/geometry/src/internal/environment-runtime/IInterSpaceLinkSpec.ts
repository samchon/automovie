import type { IAutoMovieRouteManner } from "@automovie/interface";

/** Declared inter-space link between two occurrence portals or moving part ports (#8813). */
export interface IInterSpaceLinkSpec {
  /** Stable link identifier reported in routes and refusals. */
  readonly id: string;
  /** Time to traverse the entire directed link, in seconds. */
  readonly duration?: number;
  readonly support?: IAutoMovieRouteManner.Support;
  /** Local bindings when the two ports belong to the same environment layout. */
  readonly sites?: readonly IAutoMovieRouteManner.ISiteRef[];
  readonly fromSpace?: string;
  readonly toSpace?: string;
  /** Source space occurrence identifier. */
  readonly fromOccurrence: string;
  /** Source portal or port identifier inside `fromOccurrence`. */
  readonly fromPortal: string;
  /** Destination space occurrence identifier. */
  readonly toOccurrence: string;
  /** Destination portal or port identifier inside `toOccurrence`. */
  readonly toPortal: string;
  /** Maximum 3D distance in metres between the two ports for the link to hold (inclusive). */
  readonly reach?: number;
  /** Optional inclusive control value range required for the link to hold. */
  readonly control?: {
    readonly name: string;
    readonly min: number;
    readonly max: number;
  };
  /** Permitted traversal direction; defaults to `"both"`. */
  readonly direction?: "from-to" | "to-from" | "both";
  /** Clear width in metres (overrides minimum of portal widths when stated). */
  readonly width?: number;
  /** Clear headroom in metres, or `null` for open sky. */
  readonly height?: number | null;
}
