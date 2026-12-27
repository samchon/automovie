import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { dressModel } from "../../internal/detail-forms/dressModel";
import { STAGE_CASING_COLORS } from "../../internal/stage-prop-geometry/STAGE_CASING_COLORS";
import { STAGE_CASING_DRESS } from "../../internal/stage-prop-geometry/STAGE_CASING_DRESS";
import { STAGE_CASING_REFERENCE } from "../../internal/stage-prop-geometry/STAGE_CASING_REFERENCE";
import { STAGE_CASING_UNITS } from "../../internal/stage-prop-geometry/STAGE_CASING_UNITS";
import { createStageCasingArchetype } from "../../internal/stage-prop-geometry/createStageCasingArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Declares a spent rifle casing. */
export namespace AutoMovieArchetypeStageCasing {
  /**
   * An inert spent rifle casing for the screen.
   *
   * The case stands along `+Y` from its rim at the origin to its open mouth.
   * The `grip` is a precision pinch across the body and the `mouth` the open
   * end, facing `+Y`. It is an empty brass-coloured shell with a solid head: no
   * primer, powder or projectile.
   *
   * @param params The catalogued casing or its author's own, any other size and
   *   the optional scene id.
   * @returns The inert casing and its contact frames, metres.
   */
  export function create(
    params: AutoMovieArchetypeStageCasing.IParams,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageCasing.Affordance,
    AutoMovieArchetypeStageCasing.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createStageCasingArchetype(own),
      detail,
      STAGE_CASING_DRESS,
    );
  }

  /**
   * The affordance ids. The case stands along `+Y` from its rim at the origin:
   *
   * - `grip`: the body from the rim to the shoulder, a handle the fingertips
   *   pinch in a precision grip across the case's base diameter, framed at the
   *   body's middle with `+X` up the case and `+Y` along `+Z`; any turn about it is
   *   the same grasp.
   * - `mouth`: the open neck at the case's `length`, an unrotated socket facing
   *   up.
   */
  export type Affordance = "grip" | "mouth";

  /**
   * The dimensions, metres unless stated:
   *
   * - `length`: from the rim to the mouth.
   * - `diameter`: the rim's; `lip` is its thickness.
   * - `base`, `shoulder`: the body's diameters above the groove and where it
   *   begins to narrow.
   * - `shoulderLength`, `neck`, `neckLength`: the narrowing, the open neck's
   *   outer diameter and its length.
   * - `groove`, `grooveLength`: the diameter in the groove above the rim, and
   *   its height, which the rise to the body takes once more.
   * - `head`: the solid end with the rim and the groove.
   * - `wall`: the shell's thickness.
   * - `mass`: the empty case's, kilograms.
   */
  export type Dimension =
    | "length"
    | "diameter"
    | "mass"
    | "base"
    | "shoulder"
    | "shoulderLength"
    | "neck"
    | "neckLength"
    | "lip"
    | "groove"
    | "grooveLength"
    | "head"
    | "wall";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    STAGE_CASING_UNITS;

  /** What a size is where the author states none. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> =
    STAGE_CASING_REFERENCE;

  /** The casing, any of its sizes and the scene id. */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /**
     * The catalogued .30-06 case, as when absent, or a `specimen` whose
     * `length`, `diameter`, `base` and `neck` the author states.
     */
    model?: "springfield" | "specimen";

    /** The model's id, unique in a scene; `stageCasing` when absent. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What has a colour of its own. */
  export type Colored = "rim" | "body";

  /** The authored colours of a spent casing whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = STAGE_CASING_COLORS;
}
