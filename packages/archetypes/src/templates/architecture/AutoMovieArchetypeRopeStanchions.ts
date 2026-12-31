import type {
  AutoMovieModelUnit,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { ROPE_STANCHIONS_CONSTANTS } from "../../internal/templates/rope-stanchions/ROPE_STANCHIONS_CONSTANTS";
const { ROPE_STANCHIONS_REFERENCE, ROPE_STANCHIONS_UNITS } = ROPE_STANCHIONS_CONSTANTS;
import { declareRopeStanchionsPart } from "../../internal/templates/rope-stanchions/declareRopeStanchionsPart";

/** Two freestanding stanchions connected by a rope. */
export namespace AutoMovieArchetypeRopeStanchions {
  /** The dimensions an author states, metres unless stated (`mass` in kilograms). */
  export type Dimension =
    | "base"
    | "height"
    | "length"
    | "mass"
    | "plate"
    | "post"
    | "ropeDiameter"
    | "sag";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = ROPE_STANCHIONS_UNITS;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = ROPE_STANCHIONS_REFERENCE;

  /** Parameters for declaring two rope stanchions as a reusable part. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /**
     * Grippable length at the middle of the rope, metres. Defaults to the clear span
     * between the posts when taut, or a single hand's grip breadth (`0.1` m) when sagging.
     */
    readonly gripLength?: IAutoMovieModelDeclaration.IBind<number, string>;

    /** Colors in place of the authored ones, by part. */
    readonly colors?: Readonly<Partial<Record<"base" | "post" | "rope", string>>>;
  }

  /**
   * Declare two freestanding rope stanchions as a reusable part exposing `leftPost`, `rightPost`,
   * `leftEnd`, `rightEnd` and `rope` sites.
   * Supports `detail: "low"` and `detail: "high"` (moulded column bases and capped posts) on its use.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareRopeStanchionsPart(params);
  }
}
