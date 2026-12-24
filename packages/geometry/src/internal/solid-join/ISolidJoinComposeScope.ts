import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieSolidHost } from "../../geometry/solid/IAutoMovieSolidHost";
import type { IAutoMovieSolidIntersection } from "../../geometry/solid/IAutoMovieSolidIntersection";
import type { IAutoMovieSolidJoin } from "../../geometry/solid/IAutoMovieSolidJoin";
import type { IAutoMovieSolidRail } from "../../geometry/solid/IAutoMovieSolidRail";
import type { IAutoMovieSolidSurface } from "../../geometry/solid/IAutoMovieSolidSurface";
import type { ISolidRailContactCache } from "../solid-rail/ISolidRailContactCache";

/**
 * Construction-scoped transient caches shared across clamp retries and band
 * preparation, cleared before returning any public join handle.
 */
export interface ISolidJoinComposeScope {
  active: boolean;
  part?: IAutoMovieSolidSurface;
  host?: IAutoMovieSolidHost;
  curve?: IAutoMovieSolidIntersection.ICurve;
  keep?: IAutoMovieSolidRail.Keep;
  toward?: IAutoMovieSolidJoin.IInput["toward"];
  readonly curvePoints: Map<number, IAutoMovieSolidIntersection.IPoint | null>;
  readonly columns: Map<
    number,
    IAutoMovieResult<
      IAutoMovieSolidJoin.IColumn | null,
      IAutoMovieGeometryError,
      null
    >
  >;
  readonly towardSides?: Map<
    number,
    ReturnType<NonNullable<IAutoMovieSolidJoin.IInput["toward"]>>
  >;
  readonly contacts?: Map<number, ISolidRailContactCache>;
  /** Last solved ribbons during a clamp, keyed by the captured jets and directions. */
  ribbons?: Map<number, {
    readonly part: IAutoMovieSolidSurface.IJet;
    readonly host: IAutoMovieSolidSurface.IJet;
    readonly orientation: number;
    readonly column: IAutoMovieSolidJoin.IColumn;
  }>;
}
