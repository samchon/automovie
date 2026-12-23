import type { IAutoMovieColor } from "../color/IAutoMovieColor";
import type { IAutoMovieStageLightArea } from "./IAutoMovieStageLightArea";
import type { IAutoMovieStageLightDirectional } from "./IAutoMovieStageLightDirectional";
import type { IAutoMovieStageLightPoint } from "./IAutoMovieStageLightPoint";
import type { IAutoMovieStageLightSpot } from "./IAutoMovieStageLightSpot";

/**
 * One physical light placed on the authored set.
 *
 * Each family takes exactly its own parameters: a field that cannot act on the
 * declared family is refused, not ignored. `stageScene` lowers the placement to
 * the scene light its `type` names, aiming local -Z along `direction` and
 * translating to `position`.
 */
export type IAutoMovieStageLight =
  | IAutoMovieStageLightDirectional
  | IAutoMovieStageLightPoint
  | IAutoMovieStageLightSpot
  | IAutoMovieStageLightArea;

/** Companion types of {@link IAutoMovieStageLight}. */
export namespace IAutoMovieStageLight {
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
     *
     * @minimum 0
     */
    intensity: number;
  }
}
