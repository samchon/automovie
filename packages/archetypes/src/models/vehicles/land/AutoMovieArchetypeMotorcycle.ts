import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { declareMotorcyclePart } from "../../../internal/part-templates/land/declareMotorcyclePart";
import { dressMotorcycle } from "../../../internal/vehicle-detail/dressMotorcycle";
import type { IVehicleBeam } from "../../../internal/vehicle-structures/IVehicleBeam";
import type { IVehicleLenses } from "../../../internal/vehicle-structures/IVehicleLenses";
import { MOTORCYCLE_BUILD } from "../../../internal/vehicle-structures/MOTORCYCLE_BUILD";
import { MOTORCYCLE_COLORS } from "../../../internal/vehicle-structures/MOTORCYCLE_COLORS";
import { MOTORCYCLE_MODELS } from "../../../internal/vehicle-structures/MOTORCYCLE_MODELS";
import { MOTORCYCLE_REFERENCE } from "../../../internal/vehicle-structures/MOTORCYCLE_REFERENCE";
import { MOTORCYCLE_UNITS } from "../../../internal/vehicle-structures/MOTORCYCLE_UNITS";
import { createMotorcycleArchetype } from "../../../internal/vehicle-structures/createMotorcycleArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a motorcycle or a scooter. */
export namespace AutoMovieArchetypeMotorcycle {
  /**
   * A motorcycle or a step-through scooter.
   *
   * The machine stands upright with the middle of its wheelbase over the origin
   * and its front toward `+Z`. The rider sits on the `seat` and holds the two
   * grips; the feet rest on two footrests or on a floorboard, as `feet` says.
   * Both wheels spin, and the fork turns with the handlebar about
   * an axis leaning back by the rake. Its lamps are dark until the channels
   * `headlamps`, `tailLamps`, `brakeLamps`, `indicatorLeft` and `indicatorRight` light
   * them, from 0 for off to 1 for on.
   *
   * @param params The kind, its read model and any dimension the author fixes.
   * @param seed Selects a model unless named.
   * @returns The declaration with its joints and contact sites.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypeMotorcycle.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeMotorcycle.Affordance,
    AutoMovieArchetypeMotorcycle.Dimension
  > {
    return dressMotorcycle(createMotorcycleArchetype(params, seed), detail);
  }

  /**
   * The kinds of machine:
   *
   * - `motorcycle`: a motorcycle, with pegs unless its author states a floorboard.
   * - `scooter`: a scooter, with a floorboard unless its author states pegs.
   */
  export type Kind = "motorcycle" | "scooter";

  /**
   * Where the rider's feet rest:
   *
   * - `pegs`: on a peg at either side, astride the body.
   * - `board`: on a floorboard behind a front shield, which the machine then has.
   */
  export type Feet = "pegs" | "board";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    motorcycle: true,
    scooter: true,
  });

  /**
   * The affordance ids:
   *
   * - `seat`: the rider's seat, facing forward.
   * - `leftGrip`, `rightGrip`: the handlebar's grips on `+X` and `-X`.
   * - `leftFlank`, `rightFlank`: outward centres of the saddle's sides, with pegs.
   * - `leftFootrest`, `rightFootrest`: the foot pegs.
   * - `leftFloorboard`, `rightFloorboard`: two named sole contact points on the
   *   floorboard.
   * - `floorboard`: the floor where both feet rest, open above between
   *   the front shield and the body under the seat.
   * - `steering`: the handlebar, fork and front wheel together, `+Y` up along
   *   the steering axis, a positive travel turning left.
   * - `frontSpin`, `rearSpin`: the wheels, a positive travel rolling forward.
   */
  export type Affordance =
    | "seat"
    | "leftGrip"
    | "rightGrip"
    | "leftFlank"
    | "rightFlank"
    | "leftFootrest"
    | "rightFootrest"
    | "floorboard"
    | "leftFloorboard"
    | "rightFloorboard"
    | "steering"
    | "frontSpin"
    | "rearSpin";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `seatHeight`: the seat above the ground.
   * - `wheelbase`: axle to axle.
   * - `width`: the handlebar, end to end.
   * - `wheelDiameter`, `frontWheelDiameter`: the rear and the front wheel with
   *   its tyre.
   * - `tyreWidth`, `frontTyreWidth`: across either tyre.
   * - `rake`: the steering axis from upright, degrees.
   * - `trail`: from the front tyre's contact ahead to where that axis meets the
   *   ground.
   * - `groundClearance`: the body's underside above the ground.
   * - `mass`: kerb mass, kilograms.
   *
   * A maker's figures give all of these; a `specimen`'s author states each.
   *
   * - `gripDiameter`: the bar where the hands hold it.
   * - `footrestHeight`: the foot rests above the ground.
   * - `seatWidth`, `seatDepth`: the seat across and along the machine.
   * - `forkRise`: the handlebar above the seat.
   * - `forkBack`: the handlebar behind the front axle.
   * - `pegRadius`: the foot pegs.
   *
   * The rest have an estimated value when absent:
   *
   * - `bodyWidth`: across the body, 0.3.
   * - `tyreGap`: from either tyre to the body and to the legs beside it, 0.02.
   * - `seatBack`: the seat's middle behind the machine's, 0.245.
   * - `steeringLock`: the handlebar's turn to either side, 35 degrees.
   * - `lean`: the greatest lean into a turn, {@link LEAN} degrees.
   * - `pegAhead`, `pegLength`: the pegs ahead of the seat's middle, 0.05, and out
   *   of the body, 0.15.
   * - `boardWidth`, `shieldThickness`: the floorboard and its shield across, 0.4,
   *   and the shield along the machine, 0.04.
   * - `pedestal`: the body ahead of the seat's middle, behind a floorboard, 0.25.
   * - `rimDiameter`, `frontRimDiameter`: where either tyre seats on its rim, which a
   *   read machine's tyre marking gives. Of a specimen, 17 in on a motorcycle and
   *   10 in on a scooter.
   * - `rimDepth`, `hubDiameter`, `spokeDiameter`, `axleDiameter`: how either wheel
   *   and its axle is built.
   * - `seatThickness`, `boardThickness`: of the seat and the floorboard.
   * - `forkTube`: the fork's legs and the swingarm's, across.
   * - `frameTube`: the head tube and the neck to it, across.
   * - `headTube`: with pegs, the head tube along the steering axis, and
   *   `stemShown`, the stem that shows at either of its ends.
   * - `shieldGap`: from the shield to the steering axis.
   * - `gripLength`: each grip along the handlebar.
   */
  export type Dimension =
    | "seatHeight"
    | "wheelbase"
    | "width"
    | "wheelDiameter"
    | "frontWheelDiameter"
    | "tyreWidth"
    | "frontTyreWidth"
    | "rake"
    | "trail"
    | "groundClearance"
    | "gripDiameter"
    | "footrestHeight"
    | "seatWidth"
    | "seatDepth"
    | "pegRadius"
    | "forkRise"
    | "forkBack"
    | "bodyWidth"
    | "tyreGap"
    | "seatBack"
    | "steeringLock"
    | "lean"
    | "pegAhead"
    | "pegLength"
    | "boardWidth"
    | "shieldThickness"
    | "pedestal"
    | "rimDiameter"
    | "frontRimDiameter"
    | "rimDepth"
    | "hubDiameter"
    | "spokeDiameter"
    | "axleDiameter"
    | "seatThickness"
    | "boardThickness"
    | "forkTube"
    | "frameTube"
    | "headTube"
    | "stemShown"
    | "shieldGap"
    | "gripLength"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    MOTORCYCLE_UNITS;

  /**
   * The parameters: the kind, its read model, where the feet rest, and any free
   * dimension fixed to a value inside its band.
   */
  export type IParams =
    | IMotorcycleParams
    | IBoardMotorcycleParams
    | IScooterParams
    | IPegScooterParams;

  /** A motorcycle with pegs. */
  export interface IMotorcycleParams extends IMotorcycle {
    /** `pegs`, which a motorcycle has when it is absent. */
    feet?: "pegs";
    pegRadius: number;
  }

  /** A motorcycle with a floorboard. */
  export interface IBoardMotorcycleParams extends IMotorcycle {
    feet: "board";
  }

  /** A scooter with a floorboard. */
  export interface IScooterParams extends IScooter {
    /** `board`, which a scooter has when it is absent. */
    feet?: "board";
  }

  /**
   * A scooter with pegs. Its body reaches forward to the front tyre beside the fork,
   * and it keeps the 35-degree `steeringLock` when the author states none.
   */
  export interface IPegScooterParams extends IScooter {
    feet: "pegs";
    pegRadius: number;
  }

  /** A motorcycle with one of its read machines' figures or its author's own. */
  export interface IMotorcycle extends ISharedParams {
    /** Selects the motorcycle. */
    kind: "motorcycle";

    /**
     * The CB500 Hornet or MT-07, drawn from the seed when absent, or a
     * `specimen` whose author states every published dimension.
     */
    model?: keyof typeof MOTORCYCLE_MODELS.motorcycle | "specimen";
  }

  /** A scooter with the PCX125's figures or its author's own. */
  export interface IScooter extends ISharedParams {
    /** Selects the scooter. */
    kind: "scooter";

    /**
     * The PCX125, the scooter's one read machine, or a `specimen` whose author
     * states every published dimension.
     */
    model?: keyof typeof MOTORCYCLE_MODELS.scooter | "specimen";
  }

  /**
   * The read machines, each picked whole:
   *
   * - `cb500Hornet`: the Honda CB500 Hornet motorcycle.
   * - `mt07`: the Yamaha MT-07 motorcycle.
   * - `pcx125`: the Honda PCX125 scooter.
   */
  export type Model = keyof typeof MOTORCYCLE_MODELS.motorcycle | keyof typeof MOTORCYCLE_MODELS.scooter;

  /**
   * Each kind's read machines, each whole: its seat height, wheelbase, overall
   * width (taken as the handlebar's), tyres' outer diameters and widths
   * (nominal size from rim and tyre markings), rake, trail, ground clearance and
   * kerb or wet mass. The CB500 Hornet at
   * Honda UK's page (the 2026 E-Clutch version: seat 785 mm, wheelbase 1,410,
   * 800 mm wide, 120/70 ZR17 and 160/60 ZR17, caster 25.5 degrees, trail 102 mm,
   * ground clearance 145 mm, 191 kg;
   * https://www.honda.co.uk/motorcycles/range/street/cb500-hornet/specifications-and-price.html);
   * the MT-07 at Yamaha's 2019 factsheet, p. 4 (seat 805 mm, wheel base 1,400,
   * 745 mm wide, 120/70 ZR17 and 180/55 ZR17, caster 24 degrees 50 minutes,
   * trail 90 mm, ground clearance 140 mm, wet weight 182 kg;
   * https://cdn2.yamaha-motor.eu/prod/product-assets/2019/MT07/Factsheets/2019-MT07_en.pdf);
   * the PCX125 at Honda UK's page (the 2025 version: seat 763 mm, wheelbase
   * 1,315, 740 mm wide, 110/70-14 and 130/70-13, caster 26.5 degrees, trail
   * 80 mm, ground clearance 135 mm, 134 kg;
   * https://www.honda.co.uk/motorcycles/range/scooter/pcx-125/specifications.html).
   */
  export const MODELS: Readonly<
    Record<
      Kind,
      Readonly<
        Partial<Record<Model, Readonly<Partial<Record<Dimension, number>>>>>
      >
    >
  > = MOTORCYCLE_MODELS;

  /**
   * The greatest lean of a machine whose author states none, degrees: about 50 for a rider on the road (Pirelli,
   * https://www.pirelli.com/global/en-ww/road/motorcycles/tyres/passion-for-the-two-wheels-big-challenge-high-performance-tires-49601/).
   */
  export const LEAN: number = MOTORCYCLE_REFERENCE.both.lean;

  /**
   * The parts that have a color of their own:
   *
   * - `paint`: the body, the frame's head and the shield.
   * - `steel`: the handlebar with its stem, and the pegs.
   * - `alloy`: the fork, the swingarm, the axles and the wheels.
   * - `tyres`: both tyres.
   * - `seat`: the seat's cover.
   * - `floorboard`: the floorboard.
   * - `lampShell`: the shell about the head lamp.
   */
  export type Colored =
    | "paint"
    | "steel"
    | "alloy"
    | "tyres"
    | "seat"
    | "floorboard"
    | "lampShell";

  /** The authored colors of a machine whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> =
    MOTORCYCLE_COLORS;

  /** How a machine is built where its dimensions say no more. */
  export interface IBuild {
    /**
     * Mean density of the body, which stands for the engine, the tank and the frame
     * under their covers, kilograms per cubic metre.
     */
    bodyDensity: number;

    /**
     * Where a sole stands on a peg: how much of the peg stays free at
     * either end, and how far the place reaches along the machine, metres.
     */
    footrest: { clear: number; depth: number };

    /** The lamps. */
    lamps: ILamps;
  }

  /** The lamps. Each size is a width, a height and a depth, metres. */
  export interface ILamps {
    /** The shell about the head lamp. */
    shell: readonly [number, number, number];

    /** The head lamp's lens. */
    head: readonly [number, number, number];

    /** The tail lamp. */
    tail: readonly [number, number, number];

    /** One indicator. */
    indicator: readonly [number, number, number];

    /** The shell's middle under the top of the shield, metres. */
    underShield: number;

    /** Without a shield, the shell's middle under the handlebar, metres. */
    underBar: number;

    /** The head lamp's beam. */
    beam: IVehicleBeam;

    /** The lenses' colours, unlit and lit. */
    lenses: IVehicleLenses;
  }

  /**
   * The build of a machine whose author states none. The sizes are estimates
   * that an author can state over.
   */
  export const BUILD: Readonly<IBuild> = MOTORCYCLE_BUILD;

  /** Installation measurements in metres alongside the maker's catalogue. */
  interface ISharedParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    id?: string;

    /** What the machine is called, such as `moped`; its kind when absent. */
    name?: string;
    gripDiameter: number;
    footrestHeight: number;
    seatWidth: number;
    seatDepth: number;
    forkRise: number;
    forkBack: number;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** How it is built, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /**
     * Spokes of each wheel; 10 when absent, as of a cast wheel.
     *
     * @type uint32
     * @minimum 3
     */
    spokes?: number;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: KINDS,
    feet: kindsOf<Feet>({ pegs: true, board: true }),
  } as const;

  /** Reference frame and contact measurements for each kind, in metres. */
  export const REFERENCE = {
    motorcycle: {
      seatWidth: 0.3,
      seatDepth: 0.35,
      gripDiameter: 0.022225,
      forkRise: 0.2,
      forkBack: 0.3,
      pegRadius: 0.012,
      footrestHeight: 0.34,
    },
    scooter: {
      seatWidth: 0.3,
      seatDepth: 0.35,
      gripDiameter: 0.022225,
      forkRise: 0.2,
      forkBack: 0.3,
      model: "pcx125",
      footrestHeight: 0.275,
    },
  } as const;

  /**
   * What a motorcycle or a scooter is made with, by the names of {@link Dimension}. The sizes that
   * are absent are those of its model, and of {@link REFERENCE} and the estimates of
   * {@link Dimension} where a maker publishes none. How far a machine leans is no size of it.
   */
  export type IPartParams = IMotorcyclePartParams | IScooterPartParams;

  /** A motorcycle and its read machine. */
  export interface IMotorcyclePartParams extends ISharedPartParams {
    readonly kind: "motorcycle";

    /** The read machine; the CB500 Hornet when absent. */
    readonly model?: keyof typeof MOTORCYCLE_MODELS.motorcycle;
  }

  /** A scooter and its read machine. */
  export interface IScooterPartParams extends ISharedPartParams {
    readonly kind: "scooter";

    /** The PCX125, the one read machine. */
    readonly model?: keyof typeof MOTORCYCLE_MODELS.scooter;
  }

  interface ISharedPartParams
    extends Readonly<
      Partial<
        Record<Exclude<Dimension, "lean">, IAutoMovieModelDeclaration.IBind<number, string>>
      >
    > {
    /** Where the rider's feet rest: pegs on a motorcycle and a board on a scooter when absent. */
    readonly feet?: Feet;

    /**
     * Spokes of each wheel; 10 when absent, as of a cast wheel.
     *
     * @type uint32
     * @minimum 3
     */
    readonly spokes?: number;

    /** How it is built, over {@link BUILD}. */
    readonly build?: Readonly<Partial<Pick<IBuild, "footrest" | "lamps">>>;

    /** High-detail forms in the frames of their solids, by `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * The machine of {@link create} as a part, with the sites and controls of {@link Affordance}.
   *
   * Its port `base` lies on the ground under the middle of the wheelbase. Each wheel rolls by the
   * band `frontSpinRoad` or `rearSpinRoad`, and the ports `frontSpinMark` and `rearSpinMark` lie on
   * the treads, at rest straight ahead of the axles. Its lamps are solids that give no light.
   */
  export function part(params: IPartParams = { kind: "motorcycle" }): IAutoMoviePartAssembly {
    return declareMotorcyclePart(params);
  }
}
