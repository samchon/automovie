import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { LECTERN_COLORS } from "../../internal/table-geometry/LECTERN_COLORS";
import { LECTERN_REFERENCE } from "../../internal/table-geometry/LECTERN_REFERENCE";
import { LECTERN_UNITS } from "../../internal/table-geometry/LECTERN_UNITS";
import { createLecternArchetype } from "../../internal/table-geometry/createLecternArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** A wooden floor lectern with a sloped reading surface. */
export namespace AutoMovieArchetypeLectern {
  /**
   * Declares a wooden lectern standing on the floor at the origin.
   *
   * The speaker stands on the `+Z` side, and the reading surface lies on the
   * cabinet's sloped top, falling toward them from its rear edge.
   *
   * @example
   *   const pulpit = AutoMovieArchetypeLectern.create({
   *     location,
   *     height: 1.3,
   *     slope: 25,
   *     mass: 30,
   *   });
   *
   * @param params The lectern's mass, which has no default, and any other size.
   * @param seed Decides nothing here, since no size is drawn.
   */
  export function create(
    params: AutoMovieArchetypeLectern.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLectern.Affordance,
    AutoMovieArchetypeLectern.Dimension
  > {
    return createLecternArchetype(params, seed);
  }

  /**
   * What touches the lectern, both facing out of the sloped reading surface.
   *
   * - `top`: the whole reading surface.
   * - `face`: its lower edge, on the speaker's side.
   */
  export type Affordance = "top" | "face";

  /**
   * The lectern's dimensions.
   *
   * - `width`: the reading surface and the cabinet across X.
   * - `depth`: the reading surface along its slope.
   * - `height`: its upper rear edge above the floor.
   * - `slope`: its fall toward the speaker from level.
   * - `slab`: its thickness.
   * - `panel`: the boards of the hollow cabinet.
   * - `pitch`: its fall from upright, which follows from `slope`.
   * - `rise`, `run`: its height and depth seen from the side, which follow from
   *   `depth` and `slope`.
   * - `seat`: how far the slab's upper edge stands over the cabinet's, which
   *   follows from `slab` and `slope`.
   * - `mass`: the empty lectern.
   */
  export type Dimension =
    | "width"
    | "depth"
    | "height"
    | "slope"
    | "slab"
    | "panel"
    | "pitch"
    | "rise"
    | "run"
    | "seat"
    | "mass";

  /**
   * The parts that have a color of their own:
   *
   * - `cabinet`: the cabinet on the floor.
   * - `surface`: the reading surface.
   */
  export type Colored = "cabinet" | "surface";

  /** The authored colors of a lectern whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = LECTERN_COLORS;

  /** Unit of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    LECTERN_UNITS;

  /** The lectern's mass and any size its author states. */
  export interface IParams
    extends Partial<
      Record<Exclude<Dimension, "pitch" | "rise" | "run" | "seat">, number>
    >, AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /** Mass of the empty lectern, kilograms. */
    mass: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Unique in a scene; `lectern` when absent. */
    id?: string;
  }

  /** The sizes a lectern has until its author states others. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    ...LECTERN_REFERENCE,
    mass: 22.5,
  };
}
