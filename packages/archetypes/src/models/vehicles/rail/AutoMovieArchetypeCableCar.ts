import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { CABLE_CAR_BUILD } from "../../../internal/cable-car/CABLE_CAR_BUILD";
import { CABLE_CAR_COLORS } from "../../../internal/cable-car/CABLE_CAR_COLORS";
import { CABLE_CAR_REFERENCE } from "../../../internal/cable-car/CABLE_CAR_REFERENCE";
import { CABLE_CAR_UNITS } from "../../../internal/cable-car/CABLE_CAR_UNITS";
import { createCableCarArchetype } from "../../../internal/cable-car/createCableCarArchetype";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareCableCarPart } from "../../../internal/part-templates/rail/declareCableCarPart";
import { CABLE_CAR_DRESS } from "../../../internal/vehicle-detail/CABLE_CAR_DRESS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a cable car cabin hung from its cable. */
export namespace AutoMovieArchetypeCableCar {
  /**
   * Declare a gondola of a cableway: a cabin with two facing benches and a
   * sliding double door, hung from a grip on the cable.
   *
   * The origin is the cable's centre in the grip and `+Z` runs along the
   * cable, so the identity mounts it. The cabin hangs below and swings along
   * the cable to stay level on a slope. It has no floor of its own at height
   * zero.
   *
   * @param params Source location, optional scene ID and the measurements.
   * @param seed Compiler seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypeCableCar.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCableCar.Affordance,
    AutoMovieArchetypeCableCar.Dimension
  > {
    return dressModel(
      createCableCarArchetype(params, seed),
      detail,
      CABLE_CAR_DRESS,
    );
  }

  /**
   * Places and controls:
   *
   * - `hanger`: the swing about `X` at the cable, as far either way as the build
   *   gives it.
   * - `frontDoor`: slides toward `+Z` to open; the rear leaf follows.
   * - `rearDoor`: slides toward `-Z` as `frontDoor` opens.
   * - `inside`: where passengers stand.
   * - `frontSeat` and `rearSeat`: the benches, each facing the other.
   */
  export type Affordance = "hanger" | "frontDoor" | "rearDoor" | "inside" | "frontSeat" | "rearSeat";

  /**
   * The measurements, metres except where stated:
   *
   * - `hangerLength`: from the cable down to the cabin's roof.
   * - `hangerDiameter`: the hanger.
   * - `cabinLength`: the cabin along the cable.
   * - `cabinWidth`: the cabin across.
   * - `cabinHeight`: from the floor's underside to the roof's top.
   * - `wall`: the floor, roof, walls and posts.
   * - `sill`: the solid wall under the windows.
   * - `doorWidth`: the clear doorway on the `+X` side.
   * - `seatHeight`: the benches above the floor.
   * - `seatDepth`: a bench from its front edge to its back.
   * - `mass`: the empty carriage, kilograms.
   */
  export type Dimension =
    | "hangerLength"
    | "hangerDiameter"
    | "cabinLength"
    | "cabinWidth"
    | "cabinHeight"
    | "wall"
    | "sill"
    | "doorWidth"
    | "seatHeight"
    | "seatDepth"
    | "mass";

  /** How a cable car is made. */
  export interface IBuild {
    /** How far the cabin swings to either side along the cable, degrees. */
    swing: number;

    /** The grip on the cable, in hanger diameters. */
    grip: IGrip;

    /** Opacity of the windows and the leaves of the door. */
    glazing: number;

    /** Weight of a bench by volume beside the walls: a hollow box of seats. */
    bench: number;
  }

  /** The grip, in hanger diameters. */
  export interface IGrip {
    width: number;
    height: number;
    depth: number;
  }

  /** The build of a car whose author states none; the sizes are estimates. */
  export const BUILD: Readonly<IBuild> = CABLE_CAR_BUILD;

  /**
   * The parts that have a color of their own:
   *
   * - `paint`: the roof and the panels under the windows.
   * - `frame`: the corner posts.
   * - `glass`: the windows and the leaves of the door.
   * - `hanger`: the hanger and its grip.
   * - `floor`, `benches`: each its own.
   */
  export type Colored =
    | "paint"
    | "frame"
    | "glass"
    | "hanger"
    | "floor"
    | "benches";

  /** The authored colors of a car whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> =
    CABLE_CAR_COLORS;

  /** Source location, optional scene ID, the measurements and the build. */
  export interface IParams
    extends Record<Dimension, number>, AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `cableCar`. */
    id?: string;

    /** What the car is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    CABLE_CAR_UNITS;

  /** One layout to pass to {@link create}; its sizes are estimates. */
  export const REFERENCE: Readonly<Record<Dimension, number>> =
    CABLE_CAR_REFERENCE;

  /** Sizes that differ from {@link REFERENCE}, each a number or a relation of drawn sizes. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** What the car is made to, over {@link BUILD}, of which a part reads `swing` and `grip`. */
    readonly build?: Partial<IBuild>;

    /** High-detail forms in the frames of the solids, by `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * The same gondola as a part, whose port `base` is the cable's centre in the grip.
   *
   * It has the places and controls of {@link Affordance}, and the ports `frontDoorMark` and
   * `rearDoorMark` in the middle of the edge at which the leaves of its door meet.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCableCarPart(params);
  }
}
