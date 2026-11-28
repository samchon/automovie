import type { IAutoMovieColor } from "../color/IAutoMovieColor";
import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieLightShadow } from "../scene/IAutoMovieLightShadow";

/**
 * One physical light placed on the authored set.
 *
 * Each family takes exactly its own parameters: a field that cannot act on the
 * declared family is refused, not ignored. `stageScene` lowers the placement to
 * the scene light its `type` names, aiming local -Z along `direction` and
 * translating to `position`.
 */
export type IAutoMovieStageLight =
  | IAutoMovieStageLight.IDirectional
  | IAutoMovieStageLight.IPoint
  | IAutoMovieStageLight.ISpot
  | IAutoMovieStageLight.IArea;

/** Staging light variants and their accepted input spellings. */
export namespace IAutoMovieStageLight {
  /**
   * A tagged light, or the earlier directional spelling that omits `type`.
   * Lowering reads an omitted `type` as `directional`.
   */
  export type IInput = IAutoMovieStageLight | ILegacyDirectional;

  /** The earlier directional spelling, without `type`. */
  export interface ILegacyDirectional extends Omit<IDirectional, "type"> {
    /** Absent on the earlier directional spelling. */
    type?: undefined;
  }

  /** Fields every staging light carries. */
  export interface IBase {
    /** Light identity, unique across every node of the stage. */
    node: string;

    /** Optional dramatic annotation for review; no engine stage reads it. */
    role?: "key" | "fill" | "rim" | "ambient" | "sun";

    /**
     * Linear light color with `r`, `g`, `b` in `[0, 1]` and `a` either `null`
     * or in `[0, 1]`; omitted means neutral white with `a: null`.
     */
    color?: IAutoMovieColor;

    /**
     * Finite non-negative intensity, lowered verbatim: lux for directional,
     * candela for point and spot, and nits for an area panel.
     */
    intensity: number;
  }

  /** A parallel, infinitely distant source. */
  export interface IDirectional extends IBase {
    /** Discriminator of a parallel source. */
    type: "directional";

    /** Finite nonzero world aim; local -Z is aligned with this vector. */
    direction: IAutoMovieVector3;

    /** An infinitely distant source has no world position. */
    position?: never;

    /** Parallel illumination has no distance cutoff. */
    range?: never;

    /** A parallel source has no cone. */
    coneAngle?: never;

    /** A parallel source has no panel width. */
    width?: never;

    /** A parallel source has no panel height. */
    height?: never;

    /** Enabling shadows requires the shadow-map tuning record. */
    castShadow?: boolean;

    /** Allowed only with castShadow true. */
    shadow?: IAutoMovieLightShadow;
  }

  /** An omnidirectional source at one world position. */
  export interface IPoint extends IBase {
    /** Discriminator of an omnidirectional source. */
    type: "point";

    /** Omnidirectional illumination has no aim vector. */
    direction?: never;

    /** Finite world origin in metres. */
    position: IAutoMovieVector3;

    /** Finite nonnegative cutoff in metres; omitted or zero is unbounded. */
    range?: number;

    /** An omnidirectional source has no cone. */
    coneAngle?: never;

    /** A punctual source has no panel width. */
    width?: never;

    /** A punctual source has no panel height. */
    height?: never;

    /** Enabling shadows requires the shadow-map tuning record. */
    castShadow?: boolean;

    /** Allowed only with castShadow true. */
    shadow?: IAutoMovieLightShadow;
  }

  /** An aimed punctual source with a conical beam. */
  export interface ISpot extends IBase {
    /** Discriminator of a spot source. */
    type: "spot";

    /** Finite nonzero world aim; local -Z is aligned with this vector. */
    direction: IAutoMovieVector3;

    /** Finite world origin in metres. */
    position: IAutoMovieVector3;

    /** Finite nonnegative cutoff in metres; omitted or zero is unbounded. */
    range?: number;

    /** Cone half-angle in degrees, within (0, 90]; omitted means 45. */
    coneAngle?: number;

    /** A spot source has no panel width. */
    width?: never;

    /** A spot source has no panel height. */
    height?: never;

    /** Enabling shadows requires the shadow-map tuning record. */
    castShadow?: boolean;

    /** Allowed only with castShadow true. */
    shadow?: IAutoMovieLightShadow;
  }

  /** A rectangular emitting panel with extent-dependent falloff. */
  export interface IArea extends IBase {
    /** Discriminator of an area panel. */
    type: "area";

    /** Finite nonzero world aim; local -Z is aligned with this vector. */
    direction: IAutoMovieVector3;

    /** Finite world centre in metres. */
    position: IAutoMovieVector3;

    /** Panel extent determines falloff without a separate cutoff. */
    range?: never;

    /** A rectangular panel has no spot cone. */
    coneAngle?: never;

    /** Finite positive panel width along local X, in metres. */
    width: number;

    /** Finite positive panel height along local Y, in metres. */
    height: number;

    /** Area lights render no shadow map. */
    castShadow?: never;

    /** Area lights render no shadow map. */
    shadow?: never;
  }
}
