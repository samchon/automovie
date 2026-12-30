import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { LACROSSE_CROSSE_BANDS } from "../../../internal/sport-implements/LACROSSE_CROSSE_BANDS";
import { LACROSSE_CROSSE_REFERENCE } from "../../../internal/sport-implements/LACROSSE_CROSSE_REFERENCE";
import { LACROSSE_CROSSE_UNITS } from "../../../internal/sport-implements/LACROSSE_CROSSE_UNITS";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { createLacrosseCrosseArchetype } from "../../../internal/sport-implements/createLacrosseCrosseArchetype";
import { declareLacrosseCrossePart } from "../../../internal/sport-parts/declareLacrosseCrossePart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A lacrosse stick or crosse with its netted head. */
export namespace AutoMovieArchetypeLacrosseCrosse {
  /**
   * A lacrosse crosse with a mesh pocket, scoop and shaft grip.
   *
   * The head lies at the bottom, its face toward +Z. The pocket rests behind
   * the head and the scoop marks its front edge. The pocket is strung as a ball in
   * it draws it, or hangs limp from the rim when its mesh is measured.
   *
   * Use `detail: "high"` for an eight-sided shaft with a butt cap.
   *
   * @param params The measured weight and shaft, and any size the author states.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeLacrosseCrosse.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLacrosseCrosse.Affordance,
    AutoMovieArchetypeLacrosseCrosse.Dimension
  > {
    const { detail, ...crosse } = params;
    return dressModel(
      createLacrosseCrosseArchetype(crosse, seed),
      detail,
      SPORT_DRESSES.lacrosseCrosse,
    );
  }

  /**
   * The sizes, metres unless stated:
   *
   * - `length`: from the scoop to the shaft's top.
   * - `head`, `width`: the head from scoop to throat, and its inside width.
   * - `depth`: the shaft's diameter.
   * - `rim`, `string`: the radius of the rim and of the strings.
   * - `pocketDepth`: how far the pocket hangs behind the rim.
   * - `ballDiameter`: the ball it carries.
   * - `meshFoot`: the radius of the ring that a measured `mesh` closes in at the
   *   pocket's bottom, four strings until it is stated.
   * - `rimReach`, `stringRun`, `ballSeat`: how the strings run from the rim to the
   *   pocket and hold the ball over their meeting point, which follow from the
   *   others.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "laces"
    | "length"
    | "head"
    | "width"
    | "depth"
    | "rim"
    | "string"
    | "pocketDepth"
    | "ballDiameter"
    | "meshFoot"
    | "mass"
    | "rimReach"
    | "stringRun"
    | "ballSeat";

  /**
   * The affordance ids:
   *
   * - `blade`: the head's centre in the plane of its rim, its `+Y` out of the
   *   head's face along `+Z` and its `+X` across the head. The contact is the
   *   head's width across and its length (`head`) deep.
   * - `grip`: the whole round shaft above the head, held by both hands. Its frame
   *   sits on the shaft's axis at the shaft's middle, with `+X` up the shaft
   *   and `+Y` toward `+Z`. The hands close round the shaft's diameter
   *   (`depth`), and any turn about it is the same grasp.
   * - `pocket`: where a carried ball rests in the mesh, an unrotated frame. A ball
   *   of `ballDiameter` whose origin is its bottom, set on this frame, has its
   *   centre at the head's middle and touches the strings behind it.
   * - `scoop`: the rim's lowest point at the head's front edge, which scoops a
   *   ball off the ground. Its `+Y` points along `+Z` and its `+X` across the
   *   head; the contact is the head's width across and the rim's bar deep.
   * - `lace0` and on, with a measured `mesh` only: where the mesh is laced to the
   *   rim, from its throat round, as many as `laces`.
   */
  export type Affordance =
    | "blade"
    | "grip"
    | "pocket"
    | "scoop"
    | `lace${number}`;

  /**
   * The parts that have a color of their own:
   *
   * - `shaft`, `rim`, `mesh`: each its own.
   */
  export type Colored = "mesh" | "shaft" | "rim";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.lacrosseCrosse;

  /**
   * The identifier, the measured weight and shaft, the measured mesh, and any size
   * stated in place of its reference.
   */
  export interface IParams
    extends
      Partial<Record<Exclude<Dimension, "rimReach" | "stringRun" | "ballSeat">, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `lacrosseCrosse` when absent. */
    id?: string;
    mass: number;
    depth: number;

    /**
     * In how many places, evenly round it, the pocket is laced to the rim: a string
     * from each, or a corner of a measured `mesh`; 12 when absent.
     *
     * @type uint32
     * @minimum 3
     */
    laces?: number;

    /**
     * What was measured of the pocket's mesh, which then hangs from the rim as one
     * limp bag and gives under a ball. Absent, the strings are drawn taut.
     */
    mesh?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;
  }

  /** The unit of each size. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    LACROSSE_CROSSE_UNITS;

  /** What a size is where the author states none. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    ...LACROSSE_CROSSE_REFERENCE,
    mass: 0.28,
    depth: 0.025,
  };

  /** The size that a rule gives as a range. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>> =
    LACROSSE_CROSSE_BANDS;

  /** A lacrosse crosse as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<
      Partial<
        Record<
          Exclude<Dimension, "laces" | "mass" | "meshFoot" | "rimReach" | "stringRun" | "ballSeat">,
          PartMeasure
        >
      >
    > {
    readonly massKg?: PartMeasure;
    readonly laces?: number;
    /** Measured mesh hangs as one bag, tied at three or more places around the rim. */
    readonly mesh?: IParams["mesh"];
    /** Radius of the closing ring of a measured bag, metres. */
    readonly meshFoot?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a lacrosse crosse as one part standing on its scoop at `base`.
   *
   * Exposes `blade`, `grip`, `pocket`, `scoop` and `lace0..N-1`.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareLacrosseCrossePart(params);
  }
}
