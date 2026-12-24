import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { STICK_BUILD_BANDS } from "../../../internal/sport-implements/STICK_BUILD_BANDS";
import { STICK_BUILD_UNITS } from "../../../internal/sport-implements/STICK_BUILD_UNITS";
import { STICK_REFERENCE } from "../../../internal/sport-implements/STICK_REFERENCE";
import { createStickArchetype } from "../../../internal/sport-implements/createStickArchetype";
import { AutoMovieArchetypeCricketBat } from "./AutoMovieArchetypeCricketBat";
import { AutoMovieArchetypeFieldHockeyStick } from "./AutoMovieArchetypeFieldHockeyStick";
import { AutoMovieArchetypeIceHockeyStick } from "./AutoMovieArchetypeIceHockeyStick";
import { AutoMovieArchetypeLacrosseCrosse } from "./AutoMovieArchetypeLacrosseCrosse";

/** The sticks of the stick sports: ice hockey, field hockey, lacrosse and the cricket bat. */
export namespace AutoMovieArchetypeStick {
  /**
   * Reads a saved stick recipe using its canonical producer.
   *
   * @param params The saved kind, optional identifier and any dimensions or
   *   choices the author supplied.
   * @param seed Supply a seed for any unfixed choices or measurements.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeStick.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStick.Affordance,
    AutoMovieArchetypeStick.Dimension
  > {
    return createStickArchetype(params, seed);
  }

  /**
   * The kinds of stick, each built by its own producer:
   *
   * - `iceHockey`: an ice hockey stick, `AutoMovieArchetypeIceHockeyStick`.
   * - `fieldHockey`: a field hockey stick, `AutoMovieArchetypeFieldHockeyStick`.
   * - `lacrosse`: a lacrosse crosse, `AutoMovieArchetypeLacrosseCrosse`.
   * - `cricketBat`: a cricket bat, `AutoMovieArchetypeCricketBat`.
   */
  export type Kind = "iceHockey" | "fieldHockey" | "lacrosse" | "cricketBat";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    iceHockey: true,
    fieldHockey: true,
    lacrosse: true,
    cricketBat: true,
  });

  /**
   * The affordance ids:
   *
   * - `grip`: where both hands hold the stick.
   * - `blade`: the striking face, its `+Y` out of it.
   * - `pocket`, `scoop`: the lacrosse ball's rest socket and the front edge of
   *   the head.
   * - `lace0` to `lace11`: where a crosse's limp mesh is laced to its rim.
   */
  export type Affordance =
    | "grip"
    | "blade"
    | "pocket"
    | "scoop"
    | `lace${number}`;

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: from the striking end's bottom to the shaft's or handle's top.
   * - `head`: an ice hockey blade's height, a field hockey head's height, a
   *   cricket bat blade's length, a crosse's head from scoop to throat.
   * - `reach`: an ice hockey blade's length from the heel to the toe.
   * - `width`, `depth`: an ice hockey shaft's section, a field hockey stick's
   *   breadth and thickness at the head, a cricket bat blade's width and greatest
   *   thickness, the inside width of a crosse's head and its shaft's diameter.
   * - `mass`: kilograms.
   * - `bladeThickness`: an ice hockey blade's.
   * - `curve`: how far an ice hockey blade's toe ends ahead of the line it leaves
   *   the heel along.
   * - `lie`: the angle between an ice hockey stick's blade and shaft, degrees. A
   *   stick marked 5 has 135, and each number more has 2 less.
   * - `neck`: how far an ice hockey stick's heel is moulded up the shaft.
   * - `toeLength`: a field hockey head from the heel's side to the toe's.
   * - `edge`: how thick a field hockey stick or a cricket bat stands at its sides.
   * - `ridge`: the breadth of a field hockey stick's back or a cricket bat's
   *   spine.
   * - `handleDiameter`: a field hockey stick's or a cricket bat's.
   * - `gripLength`: a field hockey stick's round handle, down from its top.
   * - `swell`: how far over its toe a cricket bat is thickest.
   * - `toeDepth`, `shoulderDepth`: a cricket bat's thickness at its toe and where
   *   its shoulders begin.
   * - `shoulder`: how far a cricket bat's shoulders draw in to the handle.
   * - `camber`, `crown`: how far a cricket bat's face falls back at its sides, and
   *   the breadth of its flat middle.
   * - `bow`: how far a cricket bat's face lies behind its toe where it is thickest.
   * - `rim`: the radius of a crosse's rim.
   * - `string`: the radius of a crosse's strings.
   * - `pocketDepth`: how far a crosse's pocket hangs behind its rim.
   * - `ballDiameter`: the ball that a crosse carries.
   * - what is {@link Derived} from them.
   */
  export type Dimension =
    | Derived
    | "length"
    | "head"
    | "reach"
    | "width"
    | "depth"
    | "mass"
    | "bladeThickness"
    | "curve"
    | "lie"
    | "neck"
    | "toeLength"
    | "edge"
    | "ridge"
    | "handleDiameter"
    | "gripLength"
    | "swell"
    | "toeDepth"
    | "shoulder"
    | "shoulderDepth"
    | "camber"
    | "crown"
    | "bow"
    | "rim"
    | "string"
    | "pocketDepth"
    | "ballDiameter";

  /**
   * What follows: how far an ice hockey stick's shaft leans, degrees; the widest
   * way across a field hockey stick, which the Rules pass through a ring of 51 mm;
   * and how a crosse's strings run to its pocket and hold a ball over their meeting
   * point.
   */
  export type Derived =
    | "lean"
    | "across"
    | "gauge"
    | "rimReach"
    | "stringRun"
    | "ballSeat";

  /** What a free dimension is, by kind, where the author states none. */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = STICK_REFERENCE;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = STICK_BUILD_UNITS;

  /**
   * The parameters: the kind, and any free dimension stated in place of its
   * reference or band.
   */
  export type IParams =
    | ({ kind: "iceHockey" } & AutoMovieArchetypeIceHockeyStick.IParams)
    | ({ kind: "fieldHockey" } & AutoMovieArchetypeFieldHockeyStick.IParams)
    | ({ kind: "lacrosse" } & AutoMovieArchetypeLacrosseCrosse.IParams)
    | ({ kind: "cricketBat" } & AutoMovieArchetypeCricketBat.IParams);

  /** The sizes an author may state, and the model's id. */
  export interface IMeasurements
    extends Partial<Record<Exclude<Dimension, Derived>, number>> {
    id?: string;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = STICK_BUILD_BANDS;

  /** Each saved selector's named producer. */
  export interface IProducers {
    /** The named producer for the saved `iceHockey` selector. */
    iceHockey: (
      params: AutoMovieArchetypeIceHockeyStick.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeIceHockeyStick.Affordance,
      AutoMovieArchetypeStick.Dimension
    >;

    /** The named producer for the saved `fieldHockey` selector. */
    fieldHockey: (
      params: AutoMovieArchetypeFieldHockeyStick.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeFieldHockeyStick.Affordance,
      AutoMovieArchetypeStick.Dimension
    >;

    /** The named producer for the saved `lacrosse` selector. */
    lacrosse: (
      params: AutoMovieArchetypeLacrosseCrosse.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeLacrosseCrosse.Affordance,
      AutoMovieArchetypeStick.Dimension
    >;

    /** The named producer for the saved `cricketBat` selector. */
    cricketBat: (
      params: AutoMovieArchetypeCricketBat.IParams,
      seed?: number,
    ) => IAutoMovieModelDeclaration<
      AutoMovieArchetypeCricketBat.Affordance,
      AutoMovieArchetypeStick.Dimension
    >;
  }

  /** The canonical producer for each saved kind. */
  export const PRODUCERS: Readonly<IProducers> = {
    iceHockey: AutoMovieArchetypeIceHockeyStick.create,
    fieldHockey: AutoMovieArchetypeFieldHockeyStick.create,
    lacrosse: AutoMovieArchetypeLacrosseCrosse.create,
    cricketBat: AutoMovieArchetypeCricketBat.create,
  };
}
