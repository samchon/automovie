import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { GOAL_BUILD_NAMES } from "../../../internal/field-and-court/GOAL_BUILD_NAMES";
import { GOAL_BUILD_NETS } from "../../../internal/field-and-court/GOAL_BUILD_NETS";
import { GOAL_BUILD_UNITS } from "../../../internal/field-and-court/GOAL_BUILD_UNITS";
import { createGoalArchetype } from "../../../internal/seeded-parameters/createGoalArchetype";
import { GOAL_BANDS } from "../../../internal/sport-implements/GOAL_BANDS";
import { AutoMovieArchetypeBasketballHoop } from "../court/AutoMovieArchetypeBasketballHoop";
import { AutoMovieArchetypeTennisNet } from "../court/AutoMovieArchetypeTennisNet";
import { AutoMovieArchetypeVolleyballNet } from "../court/AutoMovieArchetypeVolleyballNet";
import { AutoMovieArchetypeFieldGoal } from "./AutoMovieArchetypeFieldGoal";

/** Any goal, hoop or net of a sport by its `kind`: football, hockey, lacrosse, handball, basketball, volleyball, tennis. */
export namespace AutoMovieArchetypeGoal {
  /**
   * Reads a saved goal recipe using its canonical producer.
   *
   * @param params The saved kind, optional identifier and any dimensions or
   *   choices the author supplied.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeGoal.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeGoal.Affordance,
    AutoMovieArchetypeGoal.Dimension
  > {
    return createGoalArchetype(params, seed);
  }

  /* The goal's companion types, names and bands. */
  /**
   * The kinds of goal: the rectangular goals `footballGoal`, `fieldHockeyGoal`,
   * `iceHockeyGoal`, `lacrosseGoal` and `handballGoal`
   * (`AutoMovieArchetypeFieldGoal`), a `basketballHoop`
   * (`AutoMovieArchetypeBasketballHoop`), a `volleyballNet`
   * (`AutoMovieArchetypeVolleyballNet`) and a `tennisNet`
   * (`AutoMovieArchetypeTennisNet`).
   */
  export type Kind =
    | "footballGoal"
    | "fieldHockeyGoal"
    | "iceHockeyGoal"
    | "lacrosseGoal"
    | "handballGoal"
    | "basketballHoop"
    | "volleyballNet"
    | "tennisNet";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    footballGoal: true,
    fieldHockeyGoal: true,
    iceHockeyGoal: true,
    lacrosseGoal: true,
    handballGoal: true,
    basketballHoop: true,
    volleyballNet: true,
    tennisNet: true,
  });

  /** The readable name of each kind. */
  export const NAMES: Readonly<Record<Kind, string>> = GOAL_BUILD_NAMES;

  /**
   * The affordance ids:
   *
   * - `crossbar`, `mouth`: a football goal's crossbar, a bar, and its opening, an
   *   aperture.
   * - `leftPost`, `rightPost`: the upright posts on `+X` and `-X` of a football
   *   goal, a volleyball or a tennis net, bars.
   * - `rim`, `board`: a basketball ring's front, a bar, and the backboard's face.
   * - `rimLeft`, `rimRight`: two more places on a basketball ring, on either side
   *   of its front.
   * - `rimOpening`: a basketball ring's circular opening, `+Y` up at the ring's
   *   centre.
   * - `top`: a net's top as a ledge along `X`: a volleyball net's whole top, a
   *   tennis net's lowest point at its centre strap.
   * - The `Hem` of each kind, with a measured `mesh` only: where its net is tied.
   */
  export type Affordance =
    | "crossbar"
    | "mouth"
    | "leftPost"
    | "rightPost"
    | "rim"
    | "rimLeft"
    | "rimRight"
    | "rimOpening"
    | "board"
    | "top"
    | AutoMovieArchetypeFieldGoal.Hem
    | AutoMovieArchetypeBasketballHoop.Hem
    | AutoMovieArchetypeVolleyballNet.Hem
    | AutoMovieArchetypeTennisNet.Hem;

  /**
   * What was measured of a net, which then hangs limp where it is tied and gives under
   * a ball.
   */
  export interface IMesh extends Pick<IAutoMovieModelYieldSheet, "fabric" | "source"> {
    /**
     * Mass of the net with its twine, kilograms per square metre of its face.
     *
     * @exclusiveMinimum 0
     */
    weight: number;
  }

  /**
   * The free dimensions, metres unless stated:
   *
   * - `width`: a football goal's mouth, a backboard's width, a volleyball net's
   *   length, a tennis court's doubles width.
   * - `height`: a football crossbar's lower edge, a basketball ring's top, a
   *   net's top at its centre; a volleyball net's is its class's.
   * - `bar`: a football goal's post and crossbar section, a basketball ring's
   *   metal, a tennis post's side.
   * - `board`: a backboard's height or a volleyball net's width; `thickness`: a
   *   backboard's.
   * - `ring`: a basketball ring's inside diameter.
   * - `offset`: a basketball ring's nearest point from the backboard, or a net
   *   post's distance outside the court.
   * - `post`: a volleyball post's height, or a tennis net's height at its posts.
   * - `lean`, `slope`: how far a field goal's rear net leans over its height and
   *   its length up that slope, both worked out from its `pocket`.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "width"
    | "height"
    | "bar"
    | "board"
    | "thickness"
    | "ring"
    | "offset"
    | "post"
    | "lean"
    | "slope"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = GOAL_BUILD_UNITS;

  /**
   * The read net names each kind selects from in `NETS`, `never` for a kind
   * without read nets.
   */
  export interface IKindNets {
    /** None: a football goal has no read nets. */
    footballGoal: never;

    /** None: a field hockey goal has no read nets. */
    fieldHockeyGoal: never;

    /** None: an ice hockey goal has no read nets. */
    iceHockeyGoal: never;

    /** None: a lacrosse goal has no read nets. */
    lacrosseGoal: never;

    /** None: a handball goal has no read nets. */
    handballGoal: never;

    /** None: a basketball hoop has no read nets. */
    basketballHoop: never;

    /** FIVB 2.1.1's men's and women's net classes. */
    volleyballNet: "men" | "women";

    /** None: a tennis net has no read nets. */
    tennisNet: never;
  }

  /** A volleyball net's classes, FIVB 2.1.1's. */
  export type Net = IKindNets[Kind];

  /**
   * The figures each class fixes, by kind: a volleyball
   * net's top, FIVB Official Volleyball Rules 2025-2028, 2.1.1, "2.43 m for men
   * and 2.24 m for women"
   * (https://www.fivb.com/wp-content/uploads/2025/01/FIVB-Volleyball_Rules2025_2028-EN-v05.pdf).
   */
  export const NETS: Readonly<{
    [K in Kind]?: Readonly<
      Record<
        IKindNets[K],
        Readonly<Partial<Record<AutoMovieArchetypeGoal.Dimension, number>>>
      >
    >;
  }> = GOAL_BUILD_NETS;

  /**
   * The parameters: the kind, a volleyball net's class, and any free dimension
   * fixed to a value inside its band.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K> & IKindBuilds[K] & (K extends "volleyballNet" ? { postDiameter: number; meshDepth: number; antennaRadius: number; netDensity: number } : K extends "tennisNet" ? { netDensity: number } : K extends "iceHockeyGoal" ? { bar: number } : {});
  }[Kind];

  /** What each kind's own family takes beside the shared dimensions. */
  export interface IKindBuilds {
    /** A football goal's net. */
    footballGoal: AutoMovieArchetypeFieldGoal.IOwn;

    /** A field hockey goal's net. */
    fieldHockeyGoal: AutoMovieArchetypeFieldGoal.IOwn;

    /** An ice hockey goal's net. */
    iceHockeyGoal: AutoMovieArchetypeFieldGoal.IOwn;

    /** A lacrosse goal's net. */
    lacrosseGoal: AutoMovieArchetypeFieldGoal.IOwn;

    /** A handball goal's net. */
    handballGoal: AutoMovieArchetypeFieldGoal.IOwn;

    /** A hoop's side holds, board, net and pole. */
    basketballHoop: AutoMovieArchetypeBasketballHoop.IOwn;

    /** A volleyball net's own sizes. */
    volleyballNet: AutoMovieArchetypeVolleyballNet.IOwn;

    /** A tennis net's own sizes. */
    tennisNet: AutoMovieArchetypeTennisNet.IOwn;
  }

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Exclude<Dimension, "lean" | "slope">, number>
  > {
    location?: IAutoMovieCompilerLocation;
    mass: number;
    /** Which goal. */
    kind: K;

    /**
     * A volleyball net's class; drawn from the seed when absent. No other kind
     * has one.
     */
    net?: IKindNets[K];

    /**
     * `published`, the rules' sizes, when absent; a `specimen` states every size
     * its kind has.
     */
    sizes?: "published" | "specimen";

    /** The model's id, unique in a scene; `goal` when absent. */
    id?: string;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = GOAL_BANDS;

  /** Each saved selector's named producer. */
  export interface IProducers {
    /** The named producer for the saved `footballGoal` selector. */
    footballGoal: (
      params: AutoMovieArchetypeFieldGoal.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeFieldGoal.Affordance,
      AutoMovieArchetypeGoal.Dimension
    >;

    /** The named producer for the saved `fieldHockeyGoal` selector. */
    fieldHockeyGoal: (
      params: AutoMovieArchetypeFieldGoal.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeFieldGoal.Affordance,
      AutoMovieArchetypeGoal.Dimension
    >;

    /** The named producer for the saved `iceHockeyGoal` selector. */
    iceHockeyGoal: (
      params: AutoMovieArchetypeFieldGoal.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeFieldGoal.Affordance,
      AutoMovieArchetypeGoal.Dimension
    >;

    /** The named producer for the saved `lacrosseGoal` selector. */
    lacrosseGoal: (
      params: AutoMovieArchetypeFieldGoal.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeFieldGoal.Affordance,
      AutoMovieArchetypeGoal.Dimension
    >;

    /** The named producer for the saved `handballGoal` selector. */
    handballGoal: (
      params: AutoMovieArchetypeFieldGoal.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeFieldGoal.Affordance,
      AutoMovieArchetypeGoal.Dimension
    >;

    /** The named producer for the saved `basketballHoop` selector. */
    basketballHoop: (
      params: AutoMovieArchetypeBasketballHoop.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeBasketballHoop.Affordance,
      AutoMovieArchetypeGoal.Dimension
    >;

    /** The named producer for the saved `volleyballNet` selector. */
    volleyballNet: (
      params: AutoMovieArchetypeVolleyballNet.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeVolleyballNet.Affordance,
      AutoMovieArchetypeGoal.Dimension
    >;

    /** The named producer for the saved `tennisNet` selector. */
    tennisNet: (
      params: AutoMovieArchetypeTennisNet.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeTennisNet.Affordance,
      AutoMovieArchetypeGoal.Dimension
    >;
  }

  /** The canonical producer for each saved kind. */
  export const PRODUCERS: Readonly<IProducers> = {
    footballGoal: AutoMovieArchetypeFieldGoal.create,
    fieldHockeyGoal: AutoMovieArchetypeFieldGoal.create,
    iceHockeyGoal: AutoMovieArchetypeFieldGoal.create,
    lacrosseGoal: AutoMovieArchetypeFieldGoal.create,
    handballGoal: AutoMovieArchetypeFieldGoal.create,
    basketballHoop: AutoMovieArchetypeBasketballHoop.create,
    volleyballNet: AutoMovieArchetypeVolleyballNet.create,
    tennisNet: AutoMovieArchetypeTennisNet.create,
  };
}
