import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareTennisNetPart } from "../../../internal/sport-parts/declareTennisNetPart";
import { COURT_DRESSES } from "../../../internal/field-and-court/COURT_DRESSES";
import { TENNIS_NET_BANDS } from "../../../internal/field-and-court/TENNIS_NET_BANDS";
import{ TENNIS_NET_BUILD } from "../../../internal/field-and-court/TENNIS_NET_BUILD";
import { TENNIS_NET_UNITS } from "../../../internal/field-and-court/TENNIS_NET_UNITS";
import { createTennisNetArchetype } from "../../../internal/field-and-court/createTennisNetArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeFieldGoal } from "../field/AutoMovieArchetypeFieldGoal";

/** A tennis net between two posts, taped, with its centre strap. */
export namespace AutoMovieArchetypeTennisNet {
  /**
   * A tennis net with centre strap, sagging cord and post grips.
   *
   * The net spans the XY plane, with the top ledge at the centre strap and the
   * square posts outside the doubles court. With a measured `mesh` the netting hangs
   * limp under its cord and gives under a ball.
   *
   * Use `detail: "high"` for posts of rolled tube with plugged ends.
   *
   * @param params The optional identifier and dimensions fixed within their
   *   recorded bands.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeTennisNet.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTennisNet.Affordance,
    AutoMovieArchetypeTennisNet.Dimension
  > {
    const { detail, ...net } = params;
    return dressModel(
      createTennisNetArchetype(net, seed),
      detail,
      COURT_DRESSES.tennisNet,
    );
  }

  /**
   * The sizes, metres unless stated:
   *
   * - `width`: the court's width between the side lines the net spans.
   * - `height`, `post`: the net's top over the court at its centre and at its posts.
   * - `offset`: a post's distance outside the side line.
   * - `bar`: a post's side.
   * - `mass`: the net with its posts, kilograms.
   */
  export type Dimension =
    | "bar"
    | "height"
    | "mass"
    | "offset"
    | "post"
    | "width";

  /**
   * The affordance ids:
   *
   * - `leftPost`, `rightPost`: the square posts on `+X` and `-X`, `offset`
   *   outside the doubles court, each a bar gripped in a power grip over its
   *   whole height, the cord's height at the posts (`post`) plus `above`. Each
   *   frame sits on the post's axis halfway up it, with `+X` up the post and
   *   `+Y` along `+Z`; the hand wraps the post's side (`bar`).
   * - `top`: the net's lowest point at the centre strap, `height` above the
   *   court, a ledge as long as the strap is wide. Its `+Y` points up and its
   *   `+X` along the net.
   * - `Hem`, with a measured `mesh` only: where the netting is tied.
   */
  export type Affordance = "leftPost" | "rightPost" | "top" | Hem;

  /** The edges at which the netting is tied: the centre strap, and on each side the cord and the post. */
  export type Hem = "hemStrap" | `hem${"Cord" | "Post"}${"Left" | "Right"}`;

  /** What the net is made of, metres. */
  export interface IBuild {
    /** The cord's diameter. */
    cord: number;

    /** The centre strap's width. */
    strap: number;

    /** How far a post stands above the cord. */
    above: number;

    /** The visible width of the band over the cord. */
    tape: number;

    /** The width of a mesh and of its twine. */
    pitch: number;
    twine: number;

    /** Thickness of the undrawn panel that stops the ball. */
    panel: number;
  }

  /** The stock net: the rules' limits and a maker's mesh. */
  export const BUILD: Readonly<IBuild> = TENNIS_NET_BUILD;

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
    colors?: Readonly<Partial<Record<"post" | "tape" | "net", string>>>;

    /** The model's id, unique in a scene; `tennisNet` when absent. */
    id?: string;

    /** Density of the netting relative to the unweighted parts of this model, while no `mesh` gives its weight. */
    netDensity: number; mass: number;
    /**
     * `published`, the rules' court and heights, when absent; a `specimen` is a
     * net for a short court, whose sizes the author states.
     */
    sizes?: "published" | "specimen";
  } & Partial<Record<Dimension, number>>;

  /** The unit of each size. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    TENNIS_NET_UNITS;

  /** The sizes the rules give. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> =
    TENNIS_NET_BANDS;

  /** Reference net density and mass in kg/m2 and kilograms. */
  export const REFERENCE = { netDensity: 0.05, mass: 30 } as const;

  /** A tennis net as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    readonly massKg?: PartMeasure;
    readonly build?: Partial<IBuild>;
    readonly hemEdges?: boolean;
    readonly colors?: Readonly<Partial<Record<"post" | "tape" | "net", string>>>;
  }

  /**
   * Declare a regulation tennis net as one part spanning the XY plane.
   *
   * Exposes `top`, `leftPost`, `rightPost` and optional hem edge sites.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareTennisNetPart(params);
  }
}
