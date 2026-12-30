import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareBicyclePart } from "../../../internal/part-templates/land/declareBicyclePart";
import { BICYCLE_BUILD } from "../../../internal/vehicle-structures/BICYCLE_BUILD";
import { BICYCLE_COLORS } from "../../../internal/vehicle-structures/BICYCLE_COLORS";
import { BICYCLE_UNITS } from "../../../internal/vehicle-structures/BICYCLE_UNITS";
import { createBicycleArchetype } from "../../../internal/vehicle-structures/createBicycleArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a bicycle whose pedals drive its rear wheel. */
export namespace AutoMovieArchetypeBicycle {
  /**
   * A bicycle: two spoked wheels, a diamond frame, a fork that steers, a saddle,
   * handlebars, and a crank whose two pedals drive the rear wheel by a chain.
   *
   * The bicycle stands upright with its bottom bracket over the origin and its
   * front toward `+Z`. The `crank` turns both arms: at travel 0 the left arm
   * (`+X`) points straight up, at top dead centre, and a positive travel pedals
   * forward. Each pedal rides the crank and stays level, and the links of the chain
   * run with the crank round its two wheels. The rider sits on the
   * `saddle`, whose height along the seat tube from the bottom bracket is the
   * `saddleHeight` dimension, and holds the two grips.
   *
   * The fork turns on `steering` in the frame's head tube and takes the front
   * wheel and the handlebar with it. The author states the drive's gears.
   *
   * @param params The gears, and any size of the frame and of the rider's fit.
   * @param seed Draw a stock stem when the author supplies no stem length.
   * @returns The bicycle declaration with its drive.
   */
  export function create(
    params: AutoMovieArchetypeBicycle.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBicycle.Affordance,
    AutoMovieArchetypeBicycle.Dimension
  > {
    return createBicycleArchetype(params, seed);
  }

  /**
   * The stem's rise where its author's build states none, from the steering axis's
   * perpendicular, degrees: the
   * common road stem's -6 degrees, so the stem climbs from the head of the fork
   * to the handlebar at `90 - headAngle + STEM_RISE` degrees above the
   * horizontal (BikeRadar, Bike stems explained,
   * https://www.bikeradar.com/advice/buyers-guides/bike-stems; Syncros RR 2.0
   * road stem, 70 to 130 mm at -6 degrees,
   * https://bike-components.de/en/Syncros/RR-2-0-31-8-Stem-p87132).
   */
  export const STEM_RISE: number = BICYCLE_BUILD.stemRise;

  /**
   * The affordance ids:
   *
   * - `seat`: the seat, facing forward.
   * - `leftGrip`, `rightGrip`: the handlebar's grips on `+X` and `-X`, taken from
   *   above.
   * - `crank`: the crank's axle, out of the left side; its travel turns both
   *   arms, positive pedalling forward from the left arm's top dead centre.
   * - `steering`: the fork's turn about the raked steering axis with the front
   *   wheel, the stem and the handlebar, positive to the left.
   * - `leftSpindle`, `rightSpindle`: counter-rotate the pedal plates about the crank pins.
   * - `leftPedal`, `rightPedal`: the pedals, riding the crank and staying level.
   * - `frontSpin`, `rearSpin`: wheel travel about their axles, positive rolling
   *   forward.
   */
  export type Affordance =
    | "seat"
    | "leftGrip"
    | "rightGrip"
    | "crank"
    | "steering"
    | "frontSpin"
    | "rearSpin"
    | "leftPedal"
    | "rightPedal"
    | "leftSpindle"
    | "rightSpindle";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `wheelDiameter`: a wheel with its tyre.
   * - `headAngle`: the steering axis from the horizontal, degrees. With
   *   `forkOffset`, it sets the front axle, and so the wheelbase, from the
   *   head of the fork, as a frame's own geometry does.
   * - `forkOffset`: the front axle ahead of the steering axis, perpendicular
   *   to it.
   * - `bottomBracket`: the crank axle above the ground.
   * - `crank`: a crank arm's length, axle to pedal spindle.
   * - `stance`: the distance between the two crank arms' outer faces across the
   *   bicycle.
   * - `saddleHeight`: the saddle's top from the bottom bracket's centre along the
   *   seat tube.
   * - `seatAngle`: the seat tube from the horizontal, degrees.
   * - `saddleWidth`: the saddle's width.
   * - `reach`: the handlebar's middle ahead of the saddle's front, the fit's
   *   saddle-to-bar distance.
   * - `stem`: the stem's length, steering axis to handlebar clamp, rising at
   *   `stemRise` of {@link IBuild}.
   * - `handlebarWidth`: end to end.
   * - `gripDiameter`: the bar where the hands hold it.
   * - `chainstay`: the rear axle from the bottom bracket's centre.
   * - `saddleLength`: the saddle fore and aft.
   * - `pedalWidth`, `pedalDepth`: a pedal's plate across and along the bicycle.
   * - `lean`: the most the bicycle leans into a bend, degrees.
   * - `mass`: kilograms.
   * - `seatTube`: the frame's seat tube from the bottom bracket's centre to its
   *   top, where the top tube and the seat stays meet it; `seatTube`
   *   of {@link IBuild} when left out, which leaves a seat post above it.
   * - `frameTube`, `frameWall`: the frame's tubes and their wall; `stayTube` the
   *   thinner stays, fork blades and seat post.
   * - `tyreWidth`, `tyreDepth`, `wheelRim`: a tyre along the axle and from its
   *   tread to the rim, and the rim's depth; `tyreGap` the way it runs clear of the
   *   fork and the stays.
   * - `hubDiameter`, `spokeDiameter`, `frontHub`, `rearHub`: a hub's and a spoke's,
   *   and each axle's length between the fork's or the stays' ends.
   * - `chainLine`: the chain's middle from the frame's, on the right.
   * - `steeringLock`: how far the fork turns to either side, degrees.
   *
   * Each holds an estimated road bicycle's size until the author states another.
   */
  export type Dimension =
    | "wheelDiameter"
    | "headAngle"
    | "forkOffset"
    | "bottomBracket"
    | "crank"
    | "stance"
    | "saddleHeight"
    | "seatAngle"
    | "saddleWidth"
    | "reach"
    | "stem"
    | "handlebarWidth"
    | "gripDiameter"
    | "chainstay"
    | "saddleLength"
    | "pedalWidth"
    | "pedalDepth"
    | "lean"
    | "mass"
    | "seatTube"
    | "frameTube"
    | "frameWall"
    | "stayTube"
    | "tyreWidth"
    | "tyreDepth"
    | "tyreGap"
    | "wheelRim"
    | "hubDiameter"
    | "spokeDiameter"
    | "frontHub"
    | "rearHub"
    | "chainLine"
    | "steeringLock"
    | Drawn;

  /**
   * What the compiler finds from the gear that the chain lies on, and no author states:
   *
   * - `chainStep`: the chainring's radius less the sprocket's.
   * - `chainRun`: either straight run of the chain between the two wheels.
   * - `chainLean`: how far that run leans from the chainstay, degrees.
   */
  export type Drawn = "chainStep" | "chainRun" | "chainLean";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BICYCLE_UNITS;

  /**
   * The parts that have a color of their own:
   *
   * - `frame`: the frame and the fork.
   * - `metal`: the axles, the rims, the seat post, the stem and the cranks.
   * - `handlebar`, `spokes`, `tyres`, `saddle`, `pedals`: each its own.
   * - `chain`: the chain, the chainring and the sprocket.
   */
  export type Colored =
    | "frame"
    | "metal"
    | "handlebar"
    | "spokes"
    | "tyres"
    | "saddle"
    | "pedals"
    | "chain";

  /** The authored colors of a bicycle whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> =
    BICYCLE_COLORS;

  /** One gear of the chain drive. */
  export interface IGear {
    /**
     * Teeth of the chainring.
     *
     * @type uint32
     * @minimum 1
     */
    readonly chainring: number;

    /**
     * Teeth of the sprocket.
     *
     * @type uint32
     * @minimum 1
     */
    readonly sprocket: number;
  }

  /** Authored geometry in metres, angles in degrees and mass in kilograms. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Exclude<Dimension, "stem" | Drawn>, number>> {
    readonly location?: IAutoMovieCompilerLocation;
    readonly id?: string;
    /** Stem length in metres. Omit for the Syncros stock sizes. */
    readonly stem?: number;
    /**
     * Chainring and sprocket tooth counts in shift order. The chain is drawn on
     * the first of them.
     *
     * @minItems 1
     */
    readonly gears: readonly IGear[];
    /**
     * How many spokes each wheel has.
     *
     * @type uint32
     * @minimum 3
     * @default 28
     */
    readonly spokes?: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** How it is built, over {@link BUILD}. */
    build?: Partial<IBuild>;
  }

  /** How a bicycle is built where its dimensions say no more, metres unless stated. */
  export interface IBuild {
    /** Thickness of a crank arm. */
    crank: number;

    /** Diameter of a wheel's axle and radius of the crank's spindle. */
    axle: number;

    /** Thickness of a pedal. */
    pedal: number;

    /** Length of either grip along the handlebar, from its end. */
    grip: number;

    /**
     * How far the stem rises from square to the steering axis, degrees, negative for
     * one that drops.
     */
    stemRise: number;

    /** Length of the seat tube where its author states none, of the saddle's height. */
    seatTube: number;

    /** The saddle. */
    saddle: ISaddle;

    /** The frame's joints. */
    tubes: ITubes;

    /** The drive. */
    chain: IChain;
  }

  /** The saddle, wide under the sitting bones and narrow between the thighs. */
  export interface ISaddle {
    /** Its thickness, metres. */
    thick: number;

    /** How far from its rear it keeps its full width, of its length. */
    wide: number;

    /** Width of its nose, of its own. */
    nose: number;
  }

  /** The thicker and thinner places of the frame, of the frame's tube unless stated. */
  export interface ITubes {
    /** Diameter of the bottom bracket's shell. */
    bracket: number;

    /** Diameter of the head tube. */
    head: number;

    /** Diameter of the steerer inside it. */
    steerer: number;

    /** Where the top tube meets the head tube, of its height. */
    top: number;

    /** How far apart the chain stays leave the bracket, of the tyre's clear way. */
    stays: number;

    /** How far over the fork's crown the head tube begins, in diameters of a stay. */
    foot: number;

    /** How far below the stem the head tube ends, in radii of the frame's tube. */
    neck: number;

    /**
     * How far up the head tube the down tube meets it, over the front tyre, in radii of
     * the frame's tube.
     */
    down: number;
  }

  /** The chain and its two wheels. */
  export interface IChain {
    /**
     * From one link to the next, metres. A wheel of so many teeth has about that many
     * pitches round it.
     */
    pitch: number;

    /** Thickness of the chainring and the sprocket, metres. */
    plate: number;

    /** Half the height of the links, metres. */
    link: number;

    /** Width of the links across the bicycle, metres. */
    width: number;

    /** Height of a link in its middle, of its height at the pins. */
    waist: number;

    /**
     * How many arms hold the chainring to its crank.
     *
     * @type uint32
     * @minimum 1
     */
    arms: number;

    /** Radius of the opening inside the chainring, of its own. */
    ring: number;

    /** Length of an arm, of the chainring's radius. */
    reach: number;
  }

  /** The build of a bicycle whose author states none. */
  export const BUILD: Readonly<IBuild> = BICYCLE_BUILD;

  /** Reference frame measurements in metres, degrees and kilograms. */
  export const REFERENCE = {
    wheelDiameter: 0.687,
    headAngle: 72.5,
    forkOffset: 0.0475,
    bottomBracket: 0.275,
    crank: 0.1725,
    stance: 0.16,
    saddleHeight: 0.71,
    seatAngle: 73,
    saddleWidth: 0.145,
    reach: 0.52,
    handlebarWidth: 0.42,
    gripDiameter: 0.023,
    mass: 11,
    chainstay: 0.42,
    saddleLength: 0.27,
    pedalWidth: 0.09,
    pedalDepth: 0.08,
    lean: 35,
    gears: [{ chainring: 34, sprocket: 17 }],
  } as const;

  /**
   * The sizes that differ from the estimated road bicycle, by the names of {@link Dimension}. The
   * stem is the stock one of 100 mm until it is stated. How far a bicycle leans is no size of it.
   */
  export interface IPartParams
    extends Readonly<
      Partial<
        Record<Exclude<Dimension, "lean" | Drawn>, IAutoMovieModelDeclaration.IBind<number, string>>
      >
    > {
    /**
     * Chainring and sprocket tooth counts in shift order; those of {@link REFERENCE} when absent.
     * The chain lies on the first of them, and the channel `gear` selects one of several.
     *
     * @minItems 1
     */
    readonly gears?: readonly IGear[];

    /**
     * How many spokes each wheel has.
     *
     * @type uint32
     * @minimum 3
     * @default 28
     */
    readonly spokes?: number;

    /** How it is built, over {@link BUILD}. */
    readonly build?: Readonly<Partial<IBuild>>;

    /** High-detail forms in the frames of their solids, by `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * The bicycle of {@link create} as a part, with the sites and controls of {@link Affordance}.
   *
   * Its port `base` lies on the ground under the bottom bracket. Each wheel rolls by the band
   * `frontSpinRoad` or `rearSpinRoad`, and the ports `frontSpinMark` and `rearSpinMark` lie on the
   * treads, at rest straight ahead of the axles. The chain runs round both of its wheels with the
   * crank.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBicyclePart(params);
  }
}
