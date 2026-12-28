import type { IAutoMovieColor } from "../color/IAutoMovieColor";
import type { IAutoMovieCompilerLocation } from "../compiler/IAutoMovieCompilerLocation";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";

/**
 * Physical sky and distant celestial illumination authored on a scene.
 *
 * Derives directional light, colour, illuminance and sky radiance from one
 * coherent time and place declaration, or states explicit distant sources and
 * background radiance directly.
 */
export type IAutoMovieSceneSky =
  | IAutoMovieSceneSky.IAngles
  | IAutoMovieSceneSky.ISolarTime
  | IAutoMovieSceneSky.IClock
  | IAutoMovieSceneSky.ICustom;

export namespace IAutoMovieSceneSky {
  /** Optional scene-time progression rate in simulated seconds per scene second; 0 when absent. */
  export interface ITimeRate {
    /**
     * Rate of sky time progression in seconds per scene second. Absent or 0
     * holds the sky constant over the scene.
     */
    readonly timeScale?: number;
    /** Optional turbidity / atmospheric haze input; defaults to clear sky when absent. */
    readonly turbidity?: number;
    readonly location?: IAutoMovieCompilerLocation;
  }

  /** Direct solar elevation and azimuth angles relative to environment north. */
  export interface IAngles extends ITimeRate {
    readonly type: "angles";
    /** Elevation above the horizon in degrees, `[-90, 90]`. */
    readonly elevationDeg: number;
    /** Azimuth in degrees clockwise from north toward east. */
    readonly azimuthDeg: number;
  }

  /** Solar position derived from latitude, calendar date and apparent solar time. */
  export interface ISolarTime extends ITimeRate {
    readonly type: "solar-time";
    /** Latitude in degrees (`[-90, 90]`, positive north, negative south). */
    readonly latitudeDeg: number;
    /** ISO-8601 calendar date (`YYYY-MM-DD`). */
    readonly date: string;
    /** Apparent solar time in hours (`[0, 24)`). */
    readonly apparentSolarHours: number;
  }

  /**
   * Solar position derived from latitude, longitude, calendar date and civil
   * clock time with UTC offset. Longitude is required because two sites on one
   * clock see different hour angles.
   */
  export interface IClock extends ITimeRate {
    readonly type: "clock";
    /** Latitude in degrees (`[-90, 90]`, positive north, negative south). */
    readonly latitudeDeg: number;
    /** Longitude in degrees (`[-180, 180]`, positive east, negative west). */
    readonly longitudeDeg: number;
    /** ISO-8601 calendar date (`YYYY-MM-DD`). */
    readonly date: string;
    /** Local clock time in hours (`[0, 24)`). */
    readonly clockHours: number;
    /** Local clock offset from UTC in minutes (for example `+540` for UTC+9). */
    readonly utcOffsetMinutes: number;
  }

  /** Explicit distant directional sources and background radiance (for multi-source or airless skies). */
  export interface ICustom {
    readonly type: "custom";
    /** Distant directional emitters by direction toward the source and linear radiance. */
    readonly sources: readonly ICustomSource[];
    /** Uniform linear background sky radiance; black when absent. */
    readonly background?: IAutoMovieColor;
    readonly location?: IAutoMovieCompilerLocation;
  }

  /** One explicit distant celestial source. */
  export interface ICustomSource {
    /** Nonzero unit direction toward the source in the environment frame. */
    readonly direction: IAutoMovieVector3;
    /** Linear RGB radiance multiplier. */
    readonly radiance: IAutoMovieColor;
    /**
     * Angular radius of the source disc in degrees.
     *
     * @exclusiveMinimum 0
     */
    readonly angularRadiusDeg?: number;
  }
}
