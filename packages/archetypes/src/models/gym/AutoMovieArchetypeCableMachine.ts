import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import { dressModel } from "../../internal/detail-forms/dressModel";
import { declareCableMachinePart } from "../../internal/gym-parts/declareCableMachinePart";
import { CABLE_MACHINE_UNITS } from "../../internal/strength-equipment/CABLE_MACHINE_UNITS";
import { STRENGTH_COLORS } from "../../internal/strength-equipment/STRENGTH_COLORS";
import { cableMachineDress } from "../../internal/strength-equipment/cableMachineDress";
import { createCableMachine } from "../../internal/strength-equipment/createCableMachine";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/**
 * A machine that lifts a stack of weights by a cable: an adjustable column, a
 * crossover of two, a pulldown or a seated row.
 */
export namespace AutoMovieArchetypeCableMachine {
  /**
   * Declares one cable machine from its measures.
   *
   * It stands on the floor with its front post on the origin line. The user is at
   * `-Z`, facing `+Z` toward it, with the left hand at `+X`. At rest the handle
   * hangs under the pulley. `swing`, `aim` and `twist` turn the cable any way about
   * the pulley's axle and `draw` runs it out, which raises the stack by the draw
   * over `ratio`. A `high` above `low` lets the pulley slide up the column.
   *
   * One declaration makes every machine of this family: `spacing` puts two
   * columns up, `seat.knees` makes a pulldown and `seat.plates` a row.
   *
   * Use `detail: "high"` for a stack of single plates of about 5 kg, a grooved pulley,
   * rubber grips, an upholstered seat and a frame of rolled tube.
   *
   * @param params The machine's own measures.
   * @param seed Optional seed recorded with these inputs.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeCableMachine.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCableMachine.Affordance,
    AutoMovieArchetypeCableMachine.Dimension
  > {
    const { detail, ...machine } = params;
    return dressModel(
      createCableMachine(machine, seed),
      detail,
      cableMachineDress(machine),
    );
  }

  /**
   * The affordance ids. Of a machine with one column:
   *
   * - `carriage`: the pulley's slide up the column, metres above `low`; present
   *   when `high` is above `low`.
   * - `swing`: the swivel of the pulley about the vertical, degrees, positive
   *   counterclockwise from above.
   * - `aim`: the lift of the cable from hanging, about the pulley's axle, degrees,
   *   positive toward the user; 90 is level and 180 straight up.
   * - `twist`: the turn of the handle about its cable, degrees.
   * - `draw`: how far the handle is run out, metres.
   * - `stack`: how far the chosen plates are raised; it follows `draw`.
   * - `grip`: the handle, for one hand or two together.
   * - `leftGrip`, `rightGrip`: in its place with `hands`, one for each hand.
   *
   * With `spacing` each of the first six has a `left` and a `right` one, the left
   * column at `+X`, and `leftGrip` and `rightGrip` are the two handles.
   *
   * With a `seat`:
   *
   * - `seat`: the seat, its sitter facing the column.
   * - `kneeRest`: the roller over the thighs.
   * - `leftFoot`, `rightFoot`: the plates the soles press on.
   */
  export type Affordance =
    | "carriage" | "swing" | "aim" | "twist" | "draw" | "stack" | "grip"
    | "leftCarriage" | "leftSwing" | "leftAim" | "leftTwist" | "leftDraw" | "leftStack" | "leftGrip"
    | "rightCarriage" | "rightSwing" | "rightAim" | "rightTwist" | "rightDraw" | "rightStack" | "rightGrip"
    | "seat" | "kneeRest" | "leftFoot" | "rightFoot";

  /**
   * Every dimension, described at the parameters. Those of a seat, its roller and
   * its plates start with `seat`, `pad` and `plate`. The last four follow from
   * the others: the carriage's way, the stack's way, and the heights of the
   * plates that rise and that stay.
   */
  export type Dimension =
    | "height" | "width" | "depth" | "tube" | "mass" | "spacing"
    | "stackMass" | "selected" | "stackWidth" | "stackDepth" | "stackHeight" | "ratio"
    | "low" | "high" | "reach" | "pulley" | "cable" | "hang" | "draw"
    | "rod" | "rodSpacing" | "carriageHeight" | "carriageDepth" | "pulleyWidth" | "pulleyArm"
    | "handleLength" | "handleDiameter" | "yoke" | "hands" | "hand"
    | "seatHeight" | "seatWidth" | "seatDepth" | "seatThickness" | "seatAhead"
    | "padRise" | "padAhead" | "padDiameter" | "padPost"
    | "plateAhead" | "plateRise" | "plateWidth" | "plateLength" | "plateThickness"
    | "plateGap" | "plateTilt"
    | "shift" | "lift" | "lifted" | "resting";

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = CABLE_MACHINE_UNITS;

  /** Every size is the author's, so no dimension has a band. */
  export const BANDS = {} as const;

  /**
   * The parts that have a color of their own:
   *
   * - `frame`: the posts, the beams and the seat's.
   * - `metal`: the rods, the cables and the carriage.
   * - `stack`: the plates that are lifted.
   * - `handle`: the pulley and what the hand holds.
   * - `pads`: the seat and the knee roller.
   * - `footplates`: what the feet press on.
   */
  export type Colored = "frame" | "stack" | "handle" | "metal" | "footplates" | "pads";

  /** The authored colors, which stand where an author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = STRENGTH_COLORS.cableMachine;

  /** One machine. Lengths are in metres. */
  export interface IParams extends AutoMovieArchetypeDetail.IOptions {
    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    readonly location?: IAutoMovieCompilerLocation;

    /** The model's id, unique in a scene; `cableMachine` when absent. */
    id?: string;

    /** From the floor to the top of a column. */
    height: number;

    /** Length of a column's feet across the machine. */
    width: number;

    /** From the front of the front post to the back of the rear one. */
    depth: number;

    /** Side of the square tube of the frame. */
    tube: number;

    /** The whole machine with its stacks, kilograms. */
    mass: number;

    /** Between the middles of two columns; absent for one column. */
    spacing?: number;

    /** One whole stack, kilograms. */
    stackMass: number;

    /** The plates above the pin, which the cable lifts, kilograms. */
    selected: number;

    /** Across a stack. */
    stackWidth: number;

    /** Through a stack, front to back. */
    stackDepth: number;

    /** Height of a whole stack. */
    stackHeight: number;

    /**
     * Metres the handle runs for each metre of the stack. The hand feels the
     * chosen weight over this: 1 all of it, 2 half.
     */
    ratio: number;

    /** Height of the pulley's axle at the bottom of its slide. */
    low: number;

    /** Its height at the top; equal to `low` for a fixed pulley. */
    high: number;

    /** From the front post's middle forward to the pulley's axle. */
    reach: number;

    /** Diameter of the pulley. */
    pulley: number;

    /** Breadth of the pulley; 0.65 inch when absent. */
    pulleyWidth?: number;

    /** Diameter of the bar that holds the pulley's axle; a guide rod's when absent. */
    pulleyArm?: number;

    /** Height of the carriage on the front post; twice the tube when absent. */
    carriageHeight?: number;

    /** Depth of that carriage; half the tube when absent. */
    carriageDepth?: number;

    /** Diameter of the two rods that guide a stack; 3/4 inch when absent. */
    rod?: number;

    /** Between the axes of those rods; half the stack's width when absent. */
    rodSpacing?: number;

    /** Diameter of the cable. */
    cable: number;

    /** From the pulley's axle down to the handle's axis at rest. */
    hang: number;

    /** Greatest length the handle is run out. */
    draw: number;

    /** Length of the handle: a palm for a single grip, more for a bar. */
    handleLength: number;

    /** Diameter of the handle. */
    handleDiameter: number;

    /** From the end of the cable to the handle's axis along its two straps; absent, the cable ends on the handle. */
    yoke?: number;

    /** Between the middles of two hands on one handle; with one column only. */
    hands?: number;

    /** Length one hand takes of the handle, stated with `hands`. */
    hand?: number;

    /** A seat before the column; with one column only. */
    seat?: ISeat;
  }

  /** The seat, its sitter facing the column. */
  export interface ISeat {
    /** From the floor to the top of the seat. */
    height: number;

    /** Across the seat. */
    width: number;

    /** Front to back. */
    depth: number;

    /** Thickness of the pad. */
    thickness: number;

    /** From the front post's middle to the seat's front edge. */
    ahead: number;

    /** A roller that holds the thighs down, for a pulldown. */
    knees?: IKnees;

    /** Two plates for the feet, for a row. */
    plates?: IPlates;
  }

  /** The roller over the thighs. */
  export interface IKnees {
    /** From the seat's top up to the roller's axis. */
    rise: number;

    /** From the seat's front edge toward the column to the roller's axis. */
    ahead: number;

    /** Diameter of the roller. */
    diameter: number;

    /** Diameter of the post under it; half the tube when absent. */
    post?: number;
  }

  /** The two plates the feet press on. */
  export interface IPlates {
    /** From the front post's middle to the plates' faces. */
    ahead: number;

    /** From the floor to a plate's middle. */
    rise: number;

    /** Across one plate. */
    width: number;

    /** Along the sole. */
    length: number;

    /** Thickness of a plate. */
    thickness: number;

    /** Free width between the plates, which the cable passes. */
    gap: number;

    /** Angle a plate leans back from upright, degrees. */
    tilt: number;
  }

  /** Reference single-column measurements in metres and kilograms. */
  export const REFERENCE = {
    height: 2.2,
    width: 0.7,
    depth: 0.75,
    tube: 0.06,
    mass: 180,
    stackMass: 90,
    selected: 20,
    stackWidth: 0.3,
    stackDepth: 0.15,
    stackHeight: 0.9,
    ratio: 2,
    low: 0.25,
    high: 1.95,
    reach: 0.18,
    pulley: 0.12,
    cable: 0.006,
    hang: 0.2,
    draw: 2,
    handleLength: 0.13,
    handleDiameter: 0.032,
    yoke: 0.09,
  } as const;

  /** A cable machine as one part, metres, degrees and kilograms. */
  export interface IPartParams {
    readonly height?: PartMeasure;
    readonly width?: PartMeasure;
    readonly depth?: PartMeasure;
    readonly tube?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly spacing?: PartMeasure;
    readonly stackMass?: PartMeasure;
    readonly selected?: PartMeasure;
    readonly stackWidth?: PartMeasure;
    readonly stackDepth?: PartMeasure;
    readonly stackHeight?: PartMeasure;
    readonly ratio?: PartMeasure;
    readonly low?: PartMeasure;
    readonly high?: PartMeasure;
    readonly reach?: PartMeasure;
    readonly pulley?: PartMeasure;
    readonly pulleyWidth?: PartMeasure;
    readonly pulleyArm?: PartMeasure;
    readonly carriageHeight?: PartMeasure;
    readonly carriageDepth?: PartMeasure;
    readonly rod?: PartMeasure;
    readonly rodSpacing?: PartMeasure;
    readonly cable?: PartMeasure;
    readonly hang?: PartMeasure;
    readonly draw?: PartMeasure;
    readonly handleLength?: PartMeasure;
    readonly handleDiameter?: PartMeasure;
    readonly yoke?: PartMeasure;
    readonly hands?: PartMeasure;
    readonly hand?: PartMeasure;
    readonly liftedPlates?: number;
    readonly restingPlates?: number;
    readonly seat?: Readonly<{
      readonly height: PartMeasure;
      readonly width: PartMeasure;
      readonly depth: PartMeasure;
      readonly thickness: PartMeasure;
      readonly ahead: PartMeasure;
      readonly knees?: Readonly<{
        readonly rise: PartMeasure;
        readonly ahead: PartMeasure;
        readonly diameter: PartMeasure;
        readonly post?: PartMeasure;
      }>;
      readonly plates?: Readonly<{
        readonly ahead: PartMeasure;
        readonly rise: PartMeasure;
        readonly width: PartMeasure;
        readonly length: PartMeasure;
        readonly thickness: PartMeasure;
        readonly gap: PartMeasure;
        readonly tilt: PartMeasure;
      }>;
    }>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /**
   * Declare a single-column or dual-column cable machine as one part with geared weight stack
   * and optional pulldown/row seat.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareCableMachinePart(params);
  }
}
