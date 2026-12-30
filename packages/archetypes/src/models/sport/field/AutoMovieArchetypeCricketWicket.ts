import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareCricketWicketPart } from "../../../internal/sport-parts/declareCricketWicketPart";
import{ CRICKET_WICKET_REFERENCE } from "../../../internal/sport-implements/CRICKET_WICKET_REFERENCE";
import { CRICKET_WICKET_SIZES } from "../../../internal/sport-implements/CRICKET_WICKET_SIZES";
import { CRICKET_WICKET_UNITS } from "../../../internal/sport-implements/CRICKET_WICKET_UNITS";
import { SPORT_COLORS } from "../../../internal/sport-implements/SPORT_COLORS";
import { SPORT_DRESSES } from "../../../internal/sport-implements/SPORT_DRESSES";
import { createCricketWicketArchetype } from "../../../internal/sport-implements/createCricketWicketArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A cricket wicket: three stumps with two bails on them. */
export namespace AutoMovieArchetypeCricketWicket {
  /**
   * A cricket wicket at the origin, with three separately named stumps and two
   * separately named bails across X.
   *
   * The stumps' tops are domed and grooved along X, and the bails lie in the
   * grooves, each with its longer spigot on the outer stump. A bail is a piece
   * of its own that leaves the wicket (`leftBailOff`, `rightBailOff`) when it is
   * broken.
   *
   * Use `detail: "high"` for turned bails and stumps with a broken foot edge.
   *
   * @param params The kind of wicket and any size the author states.
   * @param seed No dimension is drawn; kept for a caller that seeds every model.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeCricketWicket.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCricketWicket.Affordance,
    AutoMovieArchetypeCricketWicket.Dimension
  > {
    const { detail, ...wicket } = params;
    return dressModel(
      createCricketWicketArchetype(wicket, seed),
      detail,
      SPORT_DRESSES.cricketWicket,
    );
  }

  /**
   * The wickets:
   *
   * - `senior`: the Law's wicket for senior cricket, whose height, width and bail
   *   lengths are fixed.
   * - `specimen`: the author's own, such as a junior or a garden wicket. The Law
   *   leaves its sizes to each country's governing body.
   */
  export type Kind = "senior" | "specimen";

  /**
   * The affordance ids, each an unrotated socket frame with `+Y` up that a
   * delivery aims at or an inspection reads:
   *
   * - `leftStump`, `middleStump`, `rightStump`: the middle of each stump up to its
   *   groove, the outer two on `-X` and `+X`.
   * - `leftBail`, `rightBail`: each bail's barrel centre, the left bail over the
   *   gap between the left and middle stumps on `-X` and the right bail over the
   *   other gap on `+X`; absent without bails.
   */
  export type Affordance =
    | "leftStump"
    | "middleStump"
    | "rightStump"
    | "leftBail"
    | "rightBail";

  /**
   * The dimensions, metres unless stated:
   *
   * - `height`: the stumps' tops above the ground.
   * - `width`: over the outer edges of the stumps.
   * - `diameter`: a stump's.
   * - `buried`: a stump's length in the ground; none of it when absent.
   * - `groove`, `grooveWidth`: how deep the groove lies below the domed top, and how
   *   wide it is; 0.34 of a stump's diameter when absent.
   * - `crown`: how wide the dome still is at its top; 0.8 of a stump's diameter when
   *   absent.
   * - `footRun`, `topRun`: the widths of the stump and crown at the groove edge.
   * - `grooveFoot`, `grooveTop`: at which angle from `X` the groove cuts the stump's
   *   round and the dome's top, degrees, which follow from the others.
   * - `barrelLength`, `barrelDiameter`: a bail's thick middle.
   * - `longSpigot`, `shortSpigot`: a bail's thin ends, the longer one outward.
   * - `spigotDiameter`: both spigots'.
   * - `mass`: stumps and bails together, kilograms.
   */
  export type Dimension =
    | "height"
    | "width"
    | "diameter"
    | "buried"
    | "groove"
    | "grooveWidth"
    | "crown"
    | "footRun"
    | "topRun"
    | "grooveFoot"
    | "grooveTop"
    | "barrelLength"
    | "barrelDiameter"
    | "longSpigot"
    | "shortSpigot"
    | "spigotDiameter"
    | "mass";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    CRICKET_WICKET_UNITS;

  /** The sizes that the Law fixes for the `senior` wicket. */
  export const SIZES: Readonly<Partial<Record<Dimension, number>>> =
    CRICKET_WICKET_SIZES;

  /** What a dimension is where neither the Law nor the author states it. */
  export const REFERENCE: Readonly<Partial<Record<Dimension, number>>> = {
    ...CRICKET_WICKET_REFERENCE,
    mass: 1.5,
  };

  /**
   * The parts that have a color of their own:
   *
   * - `wood`: the stumps and the bails.
   */
  export type Colored = "wood";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SPORT_COLORS.cricketWicket;

  /** The parameters: the kind, and any dimension that kind leaves open. */
  export interface IParams
    extends
      Partial<Record<Exclude<Dimension, "footRun" | "topRun" | "grooveFoot" | "grooveTop">, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    location?: IAutoMovieCompilerLocation;
    mass: number;
    /** Which wicket; `senior` when absent. */
    kind?: Kind;
    /**
     * `false` plays without bails, as the umpires may agree (Law 8.5); they lie
     * on the stumps when absent.
     */
    bails?: boolean;
    /**
     * Joules a hit needs to take the bails off, as the author measured it. Absent,
     * a hit leaves them and only the film's own break takes them off.
     */
    dislodge?: number;
    /** Optional scene id; `cricketWicket` when absent. */
    id?: string;
  }

  /** A cricket wicket as one part, metres and kilograms. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "footRun" | "topRun" | "grooveFoot" | "grooveTop" | "mass">, PartMeasure>>
    > {
    readonly massKg?: PartMeasure;
    readonly bails?: boolean;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a cricket wicket as one part across `X` with three grooved stumps and optional bails.
   *
   * Exposes `leftStump`, `middleStump`, `rightStump`, and optional `leftBail`, `rightBail`.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareCricketWicketPart(params);
  }
}
