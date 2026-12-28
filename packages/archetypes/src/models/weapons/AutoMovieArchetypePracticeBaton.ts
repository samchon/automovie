import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { CLUB_BUILD_MODELS } from "../../internal/stage-prop-geometry/CLUB_BUILD_MODELS";
import { CLUB_BUILD_UNITS } from "../../internal/stage-prop-geometry/CLUB_BUILD_UNITS";
import { CLUB_REFERENCE } from "../../internal/stage-prop-geometry/CLUB_REFERENCE";
import type { ClubDimension } from "../../internal/stage-prop-geometry/ClubDimension";
import { PRACTICE_BATON_COLORS } from "../../internal/stage-prop-geometry/PRACTICE_BATON_COLORS";
import { createPracticeBatonArchetype } from "../../internal/stage-prop-geometry/createPracticeBatonArchetype";
import { drawPracticeBaton } from "../../internal/stage-prop-geometry/drawPracticeBaton";
import { declarePracticeBatonPart } from "../../internal/striking-parts/declarePracticeBatonPart";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** A straight practice baton. */
export namespace AutoMovieArchetypePracticeBaton {
  /**
   * An inert straight practice baton for film staging.
   *
   * The digital prop stands on its butt along +Y. The saved grip and contact
   * frames remain available to existing takes.
   *
   * @param params The identifier, a catalogued baton or the author's own, its
   *   mass and any other size.
   * @param seed Select an omitted catalogue row.
   * @returns The model declaration for the compiler.

   */
  export function create(
    params: AutoMovieArchetypePracticeBaton.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePracticeBaton.Affordance,
    ClubDimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createPracticeBatonArchetype(own, seed),
      detail,
      [],
      drawPracticeBaton,
    );
  }

  /**
   * The sizes that are the reference's unless the author states them, metres:
   *
   * - `diameter`: the shaft's.
   * - `hold`: from the butt up to the middle of the hand.
   * - `sweet`: from the tip down to where a blow lands.
   */
  export type Shape = "diameter" | "hold" | "sweet";

  /**
   * The size that follows the others unless the author states it, metres:
   *
   * - `gripLength`: the run about `hold` that the hand may take; as far down as
   *   the butt and as far up, or up to where the blow lands where that is nearer.
   */
  export type Followed = "gripLength";

  /**
   * The dimensions: a {@link Shape}, a {@link Followed}, `length`, metres, and
   * `mass`, kilograms.
   */
  export type Dimension = Shape | Followed | "length" | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    CLUB_BUILD_UNITS;

  /** What a size is where the author states none. */
  export const REFERENCE: Readonly<Record<Shape | "mass", number>> = {
    ...CLUB_REFERENCE.baton,
    mass: 0.45,
  };

  /**
   * The affordance ids. The baton stands on its butt along `+Y`:
   *
   * - `grip`: the run near the butt that one hand holds in a power grip round the
   *   baton's `diameter`, `gripLength` long and framed on the axis `hold` up with
   *   `+X` along the baton and `+Y` toward `-Z`, the side the hand closes from;
   *   any turn about it is the same grasp.
   * - `face`: the striking place on the `+Z` surface `sweet` below the tip, its
   *   `+Y` out along `+Z`, where a blow lands.
   */
  export type Affordance = "grip" | "face";

  /**
   * The recorded practice batons, each fixing its length:
   *
   * - `mp24`: a 24 in baton.
   * - `mp26`: a 26 in baton.
   */
  export type Model = keyof typeof CLUB_BUILD_MODELS.baton;

  /**
   * The recorded Monadnock MP24 and MP26 batons' lengths
   * (https://www.defense-technology.com/?p=2138).
   */
  export const MODELS: Readonly<
    Record<Model, Readonly<Partial<Record<Dimension, number>>>>
  > = CLUB_BUILD_MODELS.baton;

  /** The baton's sizes and identity. */
  export interface IParams
    extends
      Partial<Record<Shape | Followed, number>>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    mass: number;

    /** Of a `specimen`, metres; a recorded baton has its own. */
    length?: number;

    /**
     * A recorded baton, or `specimen`, whose `length` the author states. Drawn
     * from the seed when absent and reported without one.
     */
    model?: Model | "specimen";

    /** The model's id, unique in a scene; `club` when absent. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What has a colour of its own. */
  export type Colored = "shaft";

  /** The authored colours of a practice baton whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = PRACTICE_BATON_COLORS;

  /**
   * The names a caller may choose from, by the parameter that takes them. A `specimen`,
   * of which the author states the sizes, is not among them.
   */
  export const CHOICES = {
    model: kindsOf<Model>(CLUB_BUILD_MODELS.baton),
  } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What differs from the recorded baton, metres. */
  export interface IPartParams
    extends Readonly<Partial<Record<Shape | Followed | "length", PartMeasure>>> {
    /** The recorded baton that gives the length; `mp24` when absent. */
    readonly model?: Model;

    /**
     * Its mass, kilograms. Absent, the MP24 at the sizes of {@link REFERENCE} has its mass and
     * any other baton weighs by its matter.
     */
    readonly kg?: number;
  }

  /**
   * Declare a baton up `+Y` from its butt at the origin, with every place of {@link Affordance}.
   *
   * @param params What differs from the recorded baton.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declarePracticeBatonPart(params, REFERENCE);
  }
}
