import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import{ kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareVolleyballNetPart } from "../../../internal/sport-parts/declareVolleyballNetPart";
import { COURT_DRESSES } from "../../../internal/field-and-court/COURT_DRESSES";
import { VOLLEYBALL_NET_BANDS } from "../../../internal/field-and-court/VOLLEYBALL_NET_BANDS";
import { VOLLEYBALL_NET_BUILD } from "../../../internal/field-and-court/VOLLEYBALL_NET_BUILD";
import { VOLLEYBALL_NET_UNITS } from "../../../internal/field-and-court/VOLLEYBALL_NET_UNITS";
import { createVolleyballNetArchetype } from "../../../internal/field-and-court/createVolleyballNetArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeFieldGoal } from "../field/AutoMovieArchetypeFieldGoal";

/** A volleyball net between two posts at the height of its class, with its antennae. */
export namespace AutoMovieArchetypeVolleyballNet {
  /**
   * A volleyball net with class-specific height, side antennas and post grips.
   *
   * The net extends along X. Top marks its upper edge and its two posts stand
   * on the floor. With a measured `mesh` the netting hangs limp under its band and
   * gives under a ball.
   *
   * Use `detail: "high"` for posts under a pressed cap.
   *
   * @param params The identifier, net class and optional dimensions. The class
   *   supplies the top height.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeVolleyballNet.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeVolleyballNet.Affordance,
    AutoMovieArchetypeVolleyballNet.Dimension
  > {
    const { detail, ...net } = params;
    return dressModel(
      createVolleyballNetArchetype(net, seed),
      detail,
      COURT_DRESSES.volleyballNet,
    );
  }

  /**
   * The sizes, metres unless stated:
   *
   * - `width`, `board`: the net's length and how far it hangs from its top.
   * - `height`: its top over the floor, which its class fixes.
   * - `offset`: a post's distance outside the side line.
   * - `post`: a post's height.
   * - `mass`: the net with its posts, kilograms.
   */
  export type Dimension =
    | "board"
    | "height"
    | "mass"
    | "offset"
    | "post"
    | "width";

  /**
   * The affordance ids:
   *
   * - `leftPost`, `rightPost`: the round posts on `+X` and `-X`, `offset` outside
   *   the side lines, each a bar gripped in a power grip over its
   *   whole height (`post`). Each frame sits on the post's axis halfway up it,
   *   with `+X` up the post and `+Y` along `+Z`; any turn about the post is the
   *   same grasp.
   * - `top`: the net's top edge at its class's height, a ledge the net's whole
   *   length (`width`). Its frame sits at the middle with `+Y` up and `+X`
   *   along the net.
   * - `Hem`, with a measured `mesh` only: where the netting is tied.
   */
  export type Affordance = "leftPost" | "rightPost" | "top" | Hem;

  /** The places at which the netting is tied: along its top and at its two lower corners. */
  export type Hem = "hemTop" | "hemFootLeft" | "hemFootRight";

  /** The class a net is hung for. */
  export type Net = "men" | "women";

  /** What the net is made of, metres. */
  export interface IBuild {
    /** From the court's middle to a side line, where the antennae stand. */
    side: number;

    /** How far an antenna stands above the net. */
    antenna: number;

    /** The height of the band along the net's top. */
    band: number;

    /** The width of a mesh and of its twine. */
    pitch: number;
    twine: number;
  }

  /** The stock net: the rules' lines, band and antennae, an estimated mesh. */
  export const BUILD: Readonly<IBuild> = VOLLEYBALL_NET_BUILD;

  /** What the author states beside the sizes. */
  export interface IOwn {
    /** Sizes in place of those of `BUILD`. */
    build?: Partial<IBuild>;

    /** What was measured of the netting. Absent, it hangs still. */
    mesh?: AutoMovieArchetypeFieldGoal.IMesh;
  }

  /** The identifier and overrides that apply to this profile. */
  export type IParams = IOwn & AutoMovieArchetypeDetail.IOptions & {
    location?: IAutoMovieCompilerLocation;

    /** Colors in place of the authored ones, by part, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<
      "post" | "net" | "band" | "antenna",
      string
    >>>;

    /** The model's id, unique in a scene; `volleyballNet` when absent. */
    id?: string;

    /** The class whose top the net has; drawn from the seed when absent. */
    net?: Net;

    /** Density of the netting and its band relative to the unweighted parts of this model; a `mesh` weighs the netting itself. */
    netDensity: number; mass: number; postDiameter: number; meshDepth: number; antennaRadius: number;
    /**
     * `published`, the rules' net, when absent; a `specimen` is a net of another
     * size, such as a children's one, whose sizes and `height` the author states
     * in place of a class.
     */
    sizes?: "published" | "specimen";
  } & Partial<Record<Dimension, number>>;

  /** The unit of each size. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    VOLLEYBALL_NET_UNITS;

  /** The sizes the rules give. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> =
    VOLLEYBALL_NET_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    net: kindsOf<Net>({
      men: true,
      women: true,
    }),
  } as const;

  /** Reference measurements in metres, kg/m2 and kilograms. */
  export const REFERENCE = {
    netDensity: 0.05,
    mass: 40,
    postDiameter: 0.1,
    meshDepth: 0.005,
    antennaRadius: 0.005,
  } as const;

  /** A volleyball net as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly net?: Net;
    readonly massKg?: PartMeasure;
    readonly postDiameter?: PartMeasure;
    readonly meshDepth?: PartMeasure;
    readonly antennaRadius?: PartMeasure;
    readonly build?: Partial<IBuild>;
    readonly hemEdges?: boolean;
    readonly colors?: Readonly<Partial<Record<"post" | "net" | "band" | "antenna", string>>>;
  }

  /**
   * Declare a regulation volleyball net as one part spanning `X` at its class height.
   *
   * Exposes `top`, `leftPost`, `rightPost` and optional hem sites.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareVolleyballNetPart(params);
  }
}
