import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareLegPressPart } from "../../internal/gym-parts/declareLegPressPart";
import type { IBarSleeveParams } from "../../internal/strength-equipment/IBarSleeveParams";
import { LEG_PRESS_UNITS } from "../../internal/strength-equipment/LEG_PRESS_UNITS";
import type { MachineSeatAffordance } from "../../internal/strength-equipment/MachineSeatAffordance";
import type { MachineSeatDimension } from "../../internal/strength-equipment/MachineSeatDimension";
import { STRENGTH_COLORS } from "../../internal/strength-equipment/STRENGTH_COLORS";
import { STRENGTH_DRESSES } from "../../internal/strength-equipment/STRENGTH_DRESSES";
import { createLegPress } from "../../internal/strength-equipment/createLegPress";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** A machine whose loaded sled the legs press up two sloped rails. */
export namespace AutoMovieArchetypeLegPress {
  /**
   * Declares one leg press standing on the floor, the seat's front edge over the
   * origin line.
   *
   * The sitter faces `+Z`, the back against the leaned pad and both soles on the
   * plate. `press` runs the sled up the rails from where it rests on its stops.
   * Its own weight and its discs come back down the slope.
   *
   * Use `detail: "high"` for upholstered pads, the tread of the foot plate, discs with a rim
   * and a hub, rubber grips and a frame of rolled tube.
   *
   * @param params The machine's own measures and its load.
   * @param seed Optional seed recorded with these inputs.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeLegPress.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLegPress.Affordance,
    AutoMovieArchetypeLegPress.Dimension
  > {
    const { detail, ...press } = params;
    return dressModel(
      createLegPress(press, seed),
      detail,
      STRENGTH_DRESSES.legPress,
    );
  }

  /**
   * The affordance ids, the left ones at `+X`:
   *
   * - `press`: how far the sled is up its rails, metres from its stops.
   * - `seat`, `backRest`: the seat and the pad behind the back.
   * - `leftFoot`, `rightFoot`: the halves of the plate, which move with the sled.
   * - `leftSeatGrip`, `rightSeatGrip`: the handles beside the seat.
   * - `leftPegMount`, `rightPegMount`: where the `bore` of the next loose plate is set.
   */
  export type Affordance =
    | MachineSeatAffordance
    | "press" | "leftFoot" | "rightFoot" | "leftPegMount" | "rightPegMount";

  /**
   * Every dimension, described at the parameters. `backRise` follows from the
   * back's length and its lean.
   */
  export type Dimension =
    | MachineSeatDimension
    | "incline" | "rail" | "gauge" | "low" | "ahead" | "start" | "travel" | "mass" | "sledMass"
    | "plateWidth" | "plateHeight" | "plateThickness" | "carriage"
    | "pegLength" | "peg" | "pegRise" | "load" | "stack" | "disc";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = LEG_PRESS_UNITS;

  /** Every size is the author's, so no dimension has a band. */
  export const BANDS = {} as const;

  /**
   * The parts that have a color of their own:
   *
   * - `frame`: the beams and the rails.
   * - `pads`: the seat, its back and its handles.
   * - `footPlate`, `pegs`, `discs`: each its own.
   */
  export type Colored = "footPlate" | "pegs" | "discs" | "frame" | "pads";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = STRENGTH_COLORS.legPress;

  /** One leg press. Lengths are in metres and angles in degrees. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    readonly location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `legPress` when absent. */
    id?: string;

    /** Angle of the rails above level. */
    incline: number;

    /** Length of a rail. */
    rail: number;

    /** Between the middles of the two rails. */
    gauge: number;

    /** From the floor to the low end of the rails. */
    low: number;

    /** From the seat's front edge forward to the low end of the rails. */
    ahead: number;

    /** From the low end of the rails to the plate as the sled rests on its stops. */
    start: number;

    /** Greatest way of the sled up the rails. */
    travel: number;

    /** Side of the square tube of the frame. */
    tube: number;

    /** The whole machine without discs, kilograms. */
    mass: number;

    /** The empty sled, a part of `mass`, kilograms. */
    sledMass: number;

    /** Length of the sled along the rails, from the plate's face. */
    carriage: number;

    /** The seat. */
    seat: ISeat;

    /** The pad behind the back. */
    back: IBack;

    /** The plate for the feet, square to the rails. */
    plate: IPlate;

    /** The two pegs for discs. */
    pegs: IPegs;

    /** The two handles beside the seat. */
    holds: IHolds;

    /** The discs on each peg; loose plates of their own when absent. */
    discs?: IBarSleeveParams.IDiscs;
  }

  /** The seat of the machine. */
  export interface ISeat {
    /** From the floor to the top of the seat. */
    height: number;

    /** Across the seat and the back. */
    width: number;

    /** Front to back. */
    depth: number;

    /** Thickness of the pad. */
    thickness: number;
  }

  /** The back pad, which starts at the seat's rear edge. */
  export interface IBack {
    /** Along the back. */
    length: number;

    /** Thickness of the pad. */
    thickness: number;

    /** Angle it leans back from upright. */
    lean: number;
  }

  /** The plate the feet press on. */
  export interface IPlate {
    /** Across both feet. */
    width: number;

    /** Along the soles, from the rails up. */
    height: number;

    /** Thickness of the plate. */
    thickness: number;
  }

  /** The pegs at the plate's two edges. */
  export interface IPegs {
    /** From the plate's edge outward. */
    length: number;

    /** Diameter of a peg. */
    diameter: number;

    /** From the plate's lower edge up to the pegs' axis. */
    rise: number;
  }

  /** The handles beside the seat. */
  export interface IHolds {
    /** Between the two handles. */
    spacing: number;

    /** From the floor to a handle's axis. */
    height: number;

    /** Length of a handle, front to back. */
    length: number;

    /** Diameter of a handle. */
    diameter: number;
  }

  /** Reference measurements in metres, degrees and kilograms. */
  export const REFERENCE = {
    incline: 45,
    rail: 1.35,
    gauge: 0.5,
    low: 0.25,
    ahead: 0.05,
    start: 0.5,
    travel: 0.5,
    tube: 0.06,
    mass: 150,
    sledMass: 45,
    carriage: 0.3,
    seat: { height: 0.35, width: 0.45, depth: 0.35, thickness: 0.07 },
    back: { length: 0.75, thickness: 0.07, lean: 45 },
    plate: { width: 0.75, height: 0.6, thickness: 0.005 },
    pegs: { length: 0.3, diameter: 0.05, rise: 0.3 },
    holds: { spacing: 0.56, height: 0.45, length: 0.12, diameter: 0.032 },
  } as const;

  /** A leg press as one part, metres, degrees and kilograms. */
  export interface IPartParams {
    readonly incline?: PartMeasure;
    readonly rail?: PartMeasure;
    readonly gauge?: PartMeasure;
    readonly low?: PartMeasure;
    readonly ahead?: PartMeasure;
    readonly start?: PartMeasure;
    readonly travel?: PartMeasure;
    readonly tube?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly sledMass?: PartMeasure;
    readonly carriage?: PartMeasure;
    readonly seat?: Readonly<{
      readonly height: PartMeasure;
      readonly width: PartMeasure;
      readonly depth: PartMeasure;
      readonly thickness: PartMeasure;
    }>;
    readonly back?: Readonly<{
      readonly length: PartMeasure;
      readonly thickness: PartMeasure;
      readonly lean: PartMeasure;
    }>;
    readonly plate?: Readonly<{
      readonly width: PartMeasure;
      readonly height: PartMeasure;
      readonly thickness: PartMeasure;
    }>;
    readonly pegs?: Readonly<{
      readonly length: PartMeasure;
      readonly diameter: PartMeasure;
      readonly rise: PartMeasure;
    }>;
    readonly holds?: Readonly<{
      readonly spacing: PartMeasure;
      readonly height: PartMeasure;
      readonly length: PartMeasure;
      readonly diameter: PartMeasure;
    }>;
    readonly discs?: Readonly<{
      readonly load: PartMeasure;
      readonly stack: PartMeasure;
      readonly disc: PartMeasure;
    }>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a 45-degree leg press as one part standing on the floor with its sled sliding up
   * two inclined rails.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareLegPressPart(params);
  }
}
