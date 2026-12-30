import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieEnvironmentWay,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { IDeclareEscalatorPartParams } from "../../../internal/architecture-parts/IDeclareEscalatorPartParams";
import { declareEscalatorPart } from "../../../internal/architecture-parts/declareEscalatorPart";

import { dressModel } from "../../../internal/detail-forms/dressModel";
import { FIXTURE_DETAILS } from "../../../internal/fixture-detail/FIXTURE_DETAILS";
import { ESCALATOR_BANDS } from "../../../internal/passenger-conveyance/ESCALATOR_BANDS";
import { ESCALATOR_BUILD } from "../../../internal/passenger-conveyance/ESCALATOR_BUILD";
import { ESCALATOR_COLORS } from "../../../internal/passenger-conveyance/ESCALATOR_COLORS";
import { ESCALATOR_GROUNDS } from "../../../internal/passenger-conveyance/ESCALATOR_GROUNDS";
import { ESCALATOR_UNITS } from "../../../internal/passenger-conveyance/ESCALATOR_UNITS";
import { createEscalatorArchetype } from "../../../internal/passenger-conveyance/createEscalatorArchetype";
import { declareEscalatorWay } from "../../../internal/passenger-conveyance/declareEscalatorWay";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares an escalator whose steps run between two floors. */
export namespace AutoMovieArchetypeEscalator {
  /**
   * An escalator between two floors: a lower landing at `y = 0` before the
   * lower comb, horizontal steps, a lower transition curve, the inclined run,
   * an upper transition curve, horizontal steps and the upper comb with its
   * landing at `y = rise`.
   *
   * The lower comb line lies across `x` at `z = 0` and the step band rises
   * toward `+Z`. The channel `run` states how many metres the band has gone: its
   * steps climb to the upper comb, turn down and come back below without end,
   * always level, and a negative value runs them down. The two handrails are
   * drawn still, since a smooth rail looks the same while it runs.
   *
   * The inclination and the speed rating are KONE's offered values, unless the
   * author states an incline and transitions of their own. EN 115-1
   * allows 35 degrees only up to a 6 m rise at 0.5 m/s, and a rating above 0.5
   * m/s only up to 30 degrees. The rating and the rise set the number of
   * horizontal steps and the transition radii by EN 115-1 as KONE states it.
   *
   * @param params Fixed dimensions, the inclination and the speed rating or the
   *   author's transitions.
   * @param seed The seed for any unfixed dimension.
   * @returns The model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeEscalator.IParams,
    seed: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeEscalator.Affordance,
    AutoMovieArchetypeEscalator.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createEscalatorArchetype(own, seed),
      detail,
      FIXTURE_DETAILS.conveyance,
    );
  }

  /**
   * The way over the steps from one floor to the other, for the object that places
   * the escalator. It is as wide as the steps, bends where they do and runs one way,
   * as the band does.
   *
   * @param props The two floors and the direction of the band.
   * @returns The way between the two floors.
   */
  export function way(
    props: AutoMovieArchetypeEscalator.IWayProps,
  ): IAutoMovieEnvironmentWay {
    return declareEscalatorWay(props);
  }

  /** A site of the escalator on which a body walks. */
  export type Ground =
    | "lowerLanding"
    | "lowerRun"
    | "lowerBend"
    | "incline"
    | "upperBend"
    | "upperRun"
    | "upperLanding";

  /** Both landings and the steps between them, for `grounds` of the object that places it. */
  export const GROUNDS: readonly Ground[] = ESCALATOR_GROUNDS;

  /** What a way over an escalator joins. */
  export interface IWayProps {
    /** Name of the way, `steps` when absent. */
    id?: string;

    /** Anchor of the place before the lower landing. */
    lower: IAutoMovieEnvironmentWay["from"];

    /** Anchor of the place behind the upper landing. */
    upper: IAutoMovieEnvironmentWay["to"];

    /** Which way the band runs, as the sign of the channel `run` does. */
    runs: "up" | "down";

    /**
     * Clear height over the steps, metres; open to the sky when absent.
     *
     * @exclusiveMinimum 0
     */
    height?: number;
  }

  /**
   * The affordance ids. The steps rise toward `+Z` from the lower comb at `Z =
   * 0`:
   *
   * - `lowerLanding`: the fixed floor plate before the lower comb, an unrotated
   *   surface frame at `y = 0` with `+Y` up, the step band's `width` across and
   *   the landing depth along `-Z`, where a rider waits and steps on.
   * - `upperLanding`: the fixed floor plate past the upper comb at `y = rise`,
   *   the same `width` across and the landing depth along `+Z`, where a rider steps
   *   off.
   * - `leftHandrail`, `rightHandrail`: the handrails on `+X` and `-X`, the
   *   `railOffset` outside the steps' edges at the `handrail` height, along the lower
   *   horizontal run of steps. Each is a handle a hand grips in a power grip
   *   round its specified diameter, framed at the run's middle with `+Y` up and `+X` along
   *   `+Z`, the run's length long. Its panel stands below it, so the hand closes
   *   from above.
   * - `step0`, `step1` and so on: the tops of the steps, numbered from the lower
   *   comb along the way they climb, each one step `pitch` deep. A rider stands
   *   on one and is carried. At rest the first ones climb and the last ones hang
   *   below.
   * - `leftGrip0`, `rightGrip0` and so on: the stretch of each handrail above the
   *   step of that number, one step pitch long, which runs with it. It stays level
   *   where the rail rises, and is taken as the handrails are.
   * - `lowerCurve`, `inclineFoot`, `inclineHead`, `upperCurve`: the places on the
   *   middle line of the steps where they leave the lower floor's level, begin the
   *   straight incline, end it, and reach the upper floor's level.
   * - `lowerRun`, `lowerBend`, `incline`, `upperBend`, `upperRun`: the ground that the
   *   steps are to a body that walks over them, a surface each, the steps' `width`
   *   across. They follow one another through the middles of the treads: level, up the
   *   lower curve, up the straight incline, up the upper curve and level.
   */
  export type Affordance =
    | "lowerLanding"
    | "upperLanding"
    | "leftHandrail"
    | "rightHandrail"
    | "lowerCurve"
    | "inclineFoot"
    | "inclineHead"
    | "upperCurve"
    | Exclude<Ground, "lowerLanding" | "upperLanding">
    | `step${number}`
    | `leftGrip${number}`
    | `rightGrip${number}`;

  /** The dimensions drawn from bands. */
  export type Drawn = "rise" | "width" | "handrail";

  /**
   * All recorded dimensions: the drawn ones, the `incline` in degrees, and those
   * that the speed rating and the rise decide where the author states none: the
   * horizontal steps at each landing (`level`), their run (`flat`) and the two
   * transition radii in metres.
   */
  export type Dimension =
    | Drawn
    | "flat"
    | "mass"
    | "incline"
    | "level"
    | "upperRadius"
    | "lowerRadius"
    | "halfIncline"
    | "lowerAdvance"
    | "upperAdvance"
    | "lowerProjection"
    | "upperProjection"
    | "lowerHalfChord"
    | "upperHalfChord"
    | "lowerApothem"
    | "upperApothem"
    | "tangentRise"
    | "tangentLength"
    | "tangentRun";

  /** KONE's offered inclinations, degrees (KONE 5.5). */
  export type Incline = 27.3 | 30 | 35;

  /** KONE's offered rated speeds, m/s (KONE 5.4). */
  export type Speed = 0.5 | 0.65 | 0.75;

  /**
   * The dimensions an author states, with an inclination and a rated speed that
   * KONE offers or with an incline and transitions of the author's own.
   */
  export type IParams = IOfferedParams | IOwnParams;

  /** An escalator of an offered inclination and rated speed. */
  export interface IOfferedParams extends ISharedParams {
    /** Inclination in degrees. */
    incline: Incline;

    /**
     * The step band speed in m/s the escalator is built for, which decides its
     * transitions.
     */
    speed: Speed;

    /** Never present: the rated speed and the rise decide the transitions. */
    transition?: never;
  }

  /** An escalator of any incline, whose transitions the author states. */
  export interface IOwnParams extends ISharedParams {
    /**
     * Inclination in degrees.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 90
     */
    incline: number;

    /** Never present: a rated speed only decides transitions. */
    speed?: never;

    /** The level steps before each comb and the curves from them to the incline. */
    transition: ITransition;
  }

  /** How an escalator's steps go from level to the incline and back. */
  export interface ITransition {
    /**
     * The horizontal steps at each landing.
     *
     * @type uint32
     * @minimum 1
     */
    level: number;

    /**
     * Radius of the curve at the upper landing, metres.
     *
     * @exclusiveMinimum 0
     */
    upperRadius: number;

    /**
     * Radius of the curve at the lower landing, metres.
     *
     * @exclusiveMinimum 0
     */
    lowerRadius: number;
  }

  /** What every escalator's author states. */
  interface ISharedParams
    extends AutoMovieArchetypeDetail.IOptions, Partial<Record<Drawn, number>> {
    /** Source of the builder call. */
    location?: IAutoMovieCompilerLocation;

    /** Installed mass in kilograms. */
    mass: number;

    /** Plate thickness, landing depth and rail geometry in metres. */
    plate: number;
    landing: number;
    railOffset: number;
    railDiameter: number;

    /** The scene's model identifier, `escalator` when omitted. */
    id?: string;

    /** Storey rise in metres. */
    rise: number;

    /** What differs from {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Units recorded in the model's draw provenance. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    ESCALATOR_UNITS;

  /** The drawn dimensions' bands. */
  export const BANDS: Readonly<Record<Drawn, IAutoMovieModelBand>> =
    ESCALATOR_BANDS;

  /** The steps, the band's way back and what stands beside it, metres. */
  export interface IBuild {
    /**
     * How deep a step is along the band.
     *
     * @exclusiveMinimum 0
     */
    pitch: number;

    /**
     * Radius on which the steps turn down behind each comb. They come back twice
     * as far below, which leaves room for a step that hangs from its tread.
     *
     * @exclusiveMinimum 0
     */
    turn: number;

    /**
     * The panel beside the steps: how far it stands above them, its thickness and
     * the gap that it leaves to them.
     */
    skirt: { above: number; thickness: number; gap: number };

    /**
     * What stands on the deck over the skirts and carries the handrails. The deck, the outer
     * cladding and the soffit are as thick as the skirts.
     */
    balustrade: IBalustrade;
  }

  /** The panel under a handrail. */
  export interface IBalustrade {
    /**
     * Its thickness, metres.
     *
     * @exclusiveMinimum 0
     */
    thickness: number;

    /**
     * How opaque it is: 1 for a sheet of metal, less for glass.
     *
     * @minimum 0
     * @maximum 1
     */
    opacity: number;
  }

  /** The build of an escalator whose author states none; the sizes are estimates. */
  export const BUILD: Readonly<IBuild> = ESCALATOR_BUILD;

  /**
   * What has a colour of its own:
   *
   * - `landings`: the two floor plates.
   * - `steps`: the steps.
   * - `skirts`: the skirts beside the steps, the decks and the outer cladding.
   * - `panels`: the panels under the handrails.
   * - `rails`: the handrails.
   */
  export type Colored = "landings" | "steps" | "skirts" | "panels" | "rails";

  /** The authored colours, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> =
    ESCALATOR_COLORS;

  /** Reference installation measurements in metres, degrees, m/s and kilograms. */
  export const REFERENCE = {
    rise: 4,
    incline: 30,
    speed: 0.5,
    mass: 7500,
    plate: 0.05,
    landing: 1,
    railOffset: 0.1,
    railDiameter: 0.08,
  } as const;

  /** Parameters for declaring an escalator as a reusable part. */
  export type IPartParams = IDeclareEscalatorPartParams;

  /**
   * Declare an escalator between two floors as a composable part with stepped
   * band, balustrades, handrails, ground/curve sites and `run` channel. Pass
   * `detail: "high"` on `AutoMovieArchetypePart.use(...)` for dressed landings and rails.
   */
  export function part(
    params: IPartParams = {},
  ): IAutoMoviePartAssembly {
    return declareEscalatorPart(params);
  }
}
