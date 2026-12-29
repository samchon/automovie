import type { IAutoMovieVector2 } from "@automovie/interface";

/** Diagnostic emitted while validating or sampling a keyed chain or station set. */
export interface IKeyedSegmentFault {
  readonly kind:
    | "duplicate-key"
    | "empty-key"
    | "self-intersection"
    | "rounding-overflow"
    | "discontinuous-law"
    | "unequal-station-keys"
    | "invalid-parameter"
    | "missing-segment";
  readonly path: readonly (string | number)[];
  readonly message: string;
  readonly keys?: readonly string[];
  readonly point?: IAutoMovieVector2;
  readonly requested?: number;
  readonly maximum?: number;
  readonly operator?: string;
}
