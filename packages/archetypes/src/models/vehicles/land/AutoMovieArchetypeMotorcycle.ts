import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
} from "@automovie/interface";

import { MOTORCYCLE_LEAN } from "../../../internal/vehicle-structures/MOTORCYCLE_LEAN";
import { MOTORCYCLE_MODELS } from "../../../internal/vehicle-structures/MOTORCYCLE_MODELS";
import { MOTORCYCLE_UNITS } from "../../../internal/vehicle-structures/MOTORCYCLE_UNITS";
import { createMotorcycleArchetype } from "../../../internal/vehicle-structures/createMotorcycleArchetype";

/** The canonical producer and authoring contract. */
export namespace AutoMovieArchetypeMotorcycle {
  /**
   * A motorcycle or a step-through scooter.
   *
   * The machine stands upright with the middle of its wheelbase over the origin
   * and its front toward `+Z`. The rider sits on the `seat` and holds the two
   * grips; the feet rest on a motorcycle's two footrests or on a scooter's
   * floorboard.
   *
   * @param params The kind, its read model and any dimension the author fixes.
   * @param seed Selects a model unless named.
   * @returns The declaration with running gear.
   */
  export function create(
    params: AutoMovieArchetypeMotorcycle.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeMotorcycle.Affordance,
    AutoMovieArchetypeMotorcycle.Dimension
  > {
    return createMotorcycleArchetype(params, seed);
  }

  /**
   * The kinds of machine:
   *
   * - `motorcycle`: a motorcycle.
   * - `scooter`: a scooter.
   */
  export type Kind = "motorcycle" | "scooter";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = ["motorcycle", "scooter"];

  /**
   * The affordance ids:
   *
   * - `seat`: the rider's seat, facing forward.
   * - `leftGrip`, `rightGrip`: the handlebar's grips on `+X` and `-X`.
   * - `leftFlank`, `rightFlank`: outward centres of the motorcycle saddle sides.
   * - `leftFootrest`, `rightFootrest`: a motorcycle's foot pegs.
   * - `leftFloorboard`, `rightFloorboard`: two named sole contact points on the
   *   scooter's board.
   * - `floorboard`: a scooter's floor, where both feet rest, open above between
   *   the front shield and the body under the seat.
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
    | "rightFloorboard";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `seatHeight`: the seat above the ground.
   * - `wheelbase`: axle to axle.
   * - `width`: the handlebar, end to end.
   * - `wheelDiameter`, `frontWheelDiameter`: the rear and the front wheel with
   *   its tyre.
   * - `gripDiameter`: the bar where the hands hold it.
   * - `footrestHeight`: the foot rests above the ground.
   * - `mass`: kerb mass, kilograms.
   */
  export type Dimension =
    | "seatHeight"
    | "wheelbase"
    | "width"
    | "wheelDiameter"
    | "frontWheelDiameter"
    | "gripDiameter"
    | "footrestHeight"
    | "seatWidth"
    | "seatDepth"
    | "pegRadius"
    | "forkRise"
    | "forkBack"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    MOTORCYCLE_UNITS;

  /**
   * The parameters: the kind, its read model, and any free dimension fixed to a
   * value inside its band.
   */
  export type IParams = IMotorcycleParams | IScooterParams;

  /** A motorcycle with one of its read machines. */
  export interface IMotorcycleParams extends ISharedParams {
    /** Selects the motorcycle. */
    kind: "motorcycle";
    pegRadius: number;

    /** The CB500 Hornet or MT-07; drawn from the seed when absent. */
    model?: Exclude<Model, "pcx125">;
  }

  /** A scooter, the PCX125. */
  export interface IScooterParams extends ISharedParams {
    /** Selects the scooter. */
    kind: "scooter";

    /** The PCX125, the scooter's one read machine. */
    model?: "pcx125";
  }

  /**
   * The read machines, each picked whole:
   *
   * - `cb500Hornet`: the Honda CB500 Hornet motorcycle.
   * - `mt07`: the Yamaha MT-07 motorcycle.
   * - `pcx125`: the Honda PCX125 scooter.
   */
  export type Model = "cb500Hornet" | "mt07" | "pcx125";

  /**
   * Each kind's read machines, each whole: its seat height, wheelbase, overall
   * width (taken as the handlebar's), tyres' outer diameters
   * (nominal size from rim and tyre markings) and kerb or wet mass. The CB500 Hornet at
   * Honda UK's page (the 2026 E-Clutch version: seat 785 mm, wheelbase 1,410,
   * 800 mm wide, 120/70 ZR17 and 160/60 ZR17, 191 kg;
   * https://www.honda.co.uk/motorcycles/range/street/cb500-hornet/specifications-and-price.html);
   * the MT-07 at Yamaha's 2019 factsheet, p. 4 (seat 805 mm, wheel base 1,400,
   * 745 mm wide, 120/70 ZR17 and 180/55 ZR17, wet weight 182 kg;
   * https://cdn2.yamaha-motor.eu/prod/product-assets/2019/MT07/Factsheets/2019-MT07_en.pdf);
   * the PCX125 at Honda UK's page (the 2025 version: seat 763 mm, wheelbase
   * 1,315, 740 mm wide, 110/70-14 and 130/70-13, 134 kg;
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
   * The greatest lean, degrees: about 50 for a rider on the road (Pirelli,
   * https://www.pirelli.com/global/en-ww/road/motorcycles/tyres/passion-for-the-two-wheels-big-challenge-high-performance-tires-49601/).
   */
  export const LEAN: number = MOTORCYCLE_LEAN;

  /** Installation measurements in metres alongside the maker's catalogue. */
  interface ISharedParams extends Partial<Record<Dimension, number>> {
    location: IAutoMovieCompilerLocation;
    id?: string;
    gripDiameter: number;
    footrestHeight: number;
    seatWidth: number;
    seatDepth: number;
    forkRise: number;
    forkBack: number;
  }
}
