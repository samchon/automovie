import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareLeverMachinePart } from "../../internal/gym-parts/declareLeverMachinePart";
import { LEVER_MACHINE_UNITS } from "../../internal/strength-equipment/LEVER_MACHINE_UNITS";
import type { MachineSeatAffordance } from "../../internal/strength-equipment/MachineSeatAffordance";
import type { MachineSeatDimension } from "../../internal/strength-equipment/MachineSeatDimension";
import { STRENGTH_COLORS } from "../../internal/strength-equipment/STRENGTH_COLORS";
import { createLeverMachine } from "../../internal/strength-equipment/createLeverMachine";
import { leverMachineDress } from "../../internal/strength-equipment/leverMachineDress";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** A machine whose lever, turning on one axis, lifts a weight stack. */
export namespace AutoMovieArchetypeLeverMachine {
  /**
   * Declares one lever machine standing on the floor, the seat's front edge over
   * the origin line.
   *
   * The user faces `+Z` with one joint of the body beside the axis: the knee on a
   * leg extension or a leg curl, the shoulder's reach on a press. `lever` swings
   * the arms from where the stack rests, and the selected plates rise with it.
   * A long seat without a back is a bench to lie on.
   *
   * Use `detail: "high"` for a stack of single plates of about 5 kg, upholstered pads, foam
   * rollers, rubber grips and a frame of rolled tube.
   *
   * @param params The machine's own measures, its lever and its stack.
   * @param seed Optional seed recorded with these inputs.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeLeverMachine.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLeverMachine.Affordance,
    AutoMovieArchetypeLeverMachine.Dimension
  > {
    const { detail, ...machine } = params;
    return dressModel(
      createLeverMachine(machine, seed),
      detail,
      leverMachineDress(machine),
    );
  }

  /**
   * The affordance ids, the left ones at `+X`:
   *
   * - `lever`: the swing of the arms, degrees from where the stack rests.
   * - `stack`: the rise of the selected plates, which follows `lever`.
   * - `seat`, `backRest`: the seat and the pad behind the back.
   * - `leftSeatGrip`, `rightSeatGrip`: the handles beside the seat.
   * - `roller`: the padded roller between the arms, `+Y` toward the limb that moves
   *   it.
   * - `leftGrip`, `rightGrip`: the handles at the ends of the arms, `+Y` toward the
   *   palm that moves them.
   * - `lapRest`: the roller over the thighs, `+Y` down on them.
   */
  export type Affordance =
    | MachineSeatAffordance
    | "lever" | "stack" | "roller" | "leftGrip" | "rightGrip" | "lapRest";

  /**
   * Every dimension, described at the parameters. `backRise` follows from the
   * back, `front` from the axis, and `lifted` and `resting` from the stack.
   */
  export type Dimension =
    | MachineSeatDimension
    | "mass" | "pivotHeight" | "pivotAhead" | "front" | "axle"
    | "arm" | "armSpacing" | "armStart" | "travel"
    | "roller" | "handleLength" | "handleDiameter"
    | "lapRise" | "lapBehind" | "lap" | "lapPost"
    | "stackMass" | "selected" | "stackWidth" | "stackDepth" | "stackHeight"
    | "rise" | "behind" | "top" | "lifted" | "resting"
    | "rod" | "rodSpacing" | "cable";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = LEVER_MACHINE_UNITS;

  /** Every size is the author's, so no dimension has a band. */
  export const BANDS = {} as const;

  /**
   * The parts that have a color of their own:
   *
   * - `frame`: the beams and the arms.
   * - `metal`: the axles, the rods and the cables.
   * - `pads`: the seat, the rollers and the handles.
   * - `stack`: the plates that are lifted.
   */
  export type Colored = "stack" | "frame" | "metal" | "pads";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = STRENGTH_COLORS.leverMachine;

  /** One lever machine. Lengths are in metres and angles in degrees. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    readonly location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `leverMachine` when absent. */
    id?: string;

    /** Side of the square tube of the frame. */
    tube: number;

    /** The whole machine with its stack, kilograms. */
    mass: number;

    /** The seat, or the bench to lie on. */
    seat: ISeat;

    /** The pad behind the back; none when absent. */
    back?: IBack;

    /** Two handles beside the seat; none when absent. */
    holds?: IHolds;

    /** The axis of the lever, across the machine. */
    pivot: IPivot;

    /** The two arms. */
    lever: ILever;

    /** What the arms end in: a roller for the legs or handles for the hands. */
    end: IRoller | IHandles;

    /** A roller that holds the thighs down; none when absent. */
    lap?: ILap;

    /** The weight stack behind the seat. */
    stack: IStack;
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

  /** The place of the lever's axis. */
  export interface IPivot {
    /** From the floor to the axis. */
    height: number;

    /** From the seat's front edge forward to the axis; negative behind the edge. */
    ahead: number;

    /** Diameter of the axle; 0.6 of the tube when absent. */
    axle?: number;
  }

  /** The arms of the lever. */
  export interface ILever {
    /** From the axis to the end of an arm. */
    arm: number;

    /** Between the middles of the two arms. */
    spacing: number;

    /** Angle of the arms as the stack rests, from straight down, positive forward. */
    start: number;

    /** Greatest swing from there. */
    travel: number;

    /**
     * `raise` swings the arms from below forward and up, `lower` the other way,
     * from the front down and back.
     */
    way: "raise" | "lower";
  }

  /** A padded roller from arm to arm. */
  export interface IRoller {
    type: "roller";

    /** Diameter of the roller. */
    diameter: number;
  }

  /** A handle on each arm, from its end inward. */
  export interface IHandles {
    type: "handles";

    /** Length of a handle. */
    length: number;

    /** Diameter of a handle. */
    diameter: number;
  }

  /** The roller over the thighs. */
  export interface ILap {
    /** From the top of the seat up to the roller's axis. */
    rise: number;

    /** From the seat's front edge back to the axis. */
    behind: number;

    /** Diameter of the roller. */
    diameter: number;

    /** Diameter of the post on each side of the seat; half the tube when absent. */
    post?: number;
  }

  /** The weight stack and its guide. */
  export interface IStack {
    /** The whole stack, kilograms. */
    mass: number;

    /** The plates over the pin, which rise with the lever, kilograms. */
    selected: number;

    /** Across a plate. */
    width: number;

    /** Front to back of a plate. */
    depth: number;

    /** Height of the whole stack. */
    height: number;

    /** How far the selected plates rise over the whole swing. */
    rise: number;

    /** From the seat's front edge back to the middle of the stack. */
    behind: number;

    /** From the floor to the top of the stack's frame. */
    top: number;

    /** Diameter of the two guide rods; 3/4 inch when absent. */
    rod?: number;

    /** Between the axes of those rods; half the plates' width when absent. */
    rodSpacing?: number;

    /** Diameter of the cable; 3/16 inch when absent. */
    cable?: number;
  }

  /** Reference leg-extension measurements in metres, degrees and kilograms. */
  export const REFERENCE = {
    tube: 0.06,
    mass: 160,
    seat: { height: 0.55, width: 0.4318, depth: 0.5588, thickness: 0.0508 },
    back: { length: 0.381, thickness: 0.0508, lean: 15 },
    holds: { spacing: 0.5, height: 0.58, length: 0.12, diameter: 0.032 },
    pivot: { height: 0.5, ahead: 0.05 },
    lever: { arm: 0.35, spacing: 0.52, start: 15, travel: 75, way: "raise" },
    end: { type: "roller", diameter: 0.11 },
    stack: {
      mass: 90,
      selected: 40,
      width: 0.3,
      depth: 0.12,
      height: 0.5,
      rise: 0.3,
      behind: 0.95,
      top: 0.9906,
    },
  } as const;

  /** A lever machine as one part, metres, degrees and kilograms. */
  export interface IPartParams {
    readonly tube?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly liftedPlates?: number;
    readonly restingPlates?: number;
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
    readonly holds?: Readonly<{
      readonly spacing: PartMeasure;
      readonly height: PartMeasure;
      readonly length: PartMeasure;
      readonly diameter: PartMeasure;
    }>;
    readonly pivot?: Readonly<{
      readonly height: PartMeasure;
      readonly ahead: PartMeasure;
      readonly axle?: PartMeasure;
    }>;
    readonly lever?: Readonly<{
      readonly arm: PartMeasure;
      readonly spacing: PartMeasure;
      readonly start: PartMeasure;
      readonly travel: PartMeasure;
      readonly way: "raise" | "lower";
    }>;
    readonly end?:
      | Readonly<{ readonly type: "roller"; readonly diameter: PartMeasure }>
      | Readonly<{
          readonly type: "handles";
          readonly length: PartMeasure;
          readonly diameter: PartMeasure;
        }>;
    readonly lap?: Readonly<{
      readonly rise: PartMeasure;
      readonly behind: PartMeasure;
      readonly diameter: PartMeasure;
      readonly post?: PartMeasure;
    }>;
    readonly stack?: Readonly<{
      readonly mass: PartMeasure;
      readonly selected: PartMeasure;
      readonly width: PartMeasure;
      readonly depth: PartMeasure;
      readonly height: PartMeasure;
      readonly rise: PartMeasure;
      readonly behind: PartMeasure;
      readonly top: PartMeasure;
      readonly rod?: PartMeasure;
      readonly rodSpacing?: PartMeasure;
      readonly cable?: PartMeasure;
    }>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a selectorized lever machine as one part with a hinged lever coupled to its
   * rear weight stack.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareLeverMachinePart(params);
  }
}
