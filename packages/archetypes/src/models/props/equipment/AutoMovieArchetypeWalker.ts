import type { IAutoMovieModelDeclaration, IAutoMovieCompilerLocation } from "@automovie/interface";
import { createRollatorArchetype } from "../../../internal/mobility-aid-geometry/createRollatorArchetype";
import { createWalkerArchetype } from "../../../internal/mobility-aid-geometry/createWalkerArchetype";
import { type AutoMovieArchetypeMobilityAid } from "./AutoMovieArchetypeMobilityAid";

/** Public operations for Auto Movie Archetype Walker. */
export namespace AutoMovieArchetypeWalker {
  /**
   * A walking frame on two front wheels and two rear feet with a paired hand-grip and a central floor
   * reference; or, with `variant: "rollator"`, a four-wheeled rollator with
   * squeeze brake levers and a folding seat.
   *
   * @param params Source, model selection and measurements in metres and kilograms.
   * @param seed Stream for open choices and adjustable heights.
   * @returns A model declaration with support and handle sites.
   */
  export function create(
    params: AutoMovieArchetypeWalker.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWalker.Affordance,
    AutoMovieArchetypeWalker.Dimension
  >;
  export function create(
    params: AutoMovieArchetypeWalker.IRollatorParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWalker.RollatorAffordance,
    AutoMovieArchetypeWalker.RollatorDimension
  >;
  export function create(
    params: AutoMovieArchetypeWalker.IParams | AutoMovieArchetypeWalker.IRollatorParams,
    seed?: number,
  ):
    | IAutoMovieModelDeclaration<
        AutoMovieArchetypeWalker.Affordance,
        AutoMovieArchetypeWalker.Dimension
      >
    | IAutoMovieModelDeclaration<
        AutoMovieArchetypeWalker.RollatorAffordance,
        AutoMovieArchetypeWalker.RollatorDimension
      > {
    return params.variant === "rollator"
      ? createRollatorArchetype(params, seed)
      : createWalkerArchetype(params, seed);
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = AutoMovieArchetypeMobilityAid.Dimension;

  /**
   * The affordance ids. The frame stands on four legs with its open back toward
   * `-Z`, where the user stands, and its front bar on `+Z`:
   *
   * - `leftGrip`, `rightGrip`: the side rails' tops on `+X` and `-X` at the
   *   handle `height`, handles the hands hold in a power grip round the tube's
   *   `diameter`. Each joins the front and rear tubes, framed at its middle with `+Y`
   *   up and `+X` along `+Z`; any turn about it is the same grasp.
   * - `tip`: the floor reference at the model's origin, between the legs, a
   *   surface whose `+Y` points down onto the floor.
   */
  export type Affordance = "leftGrip" | "rightGrip" | "tip";

  /**
   * The rollator's affordance ids:
   *
   * - `leftGrip`, `rightGrip`, `tip`: as on the frame.
   * - `seat`: the folding seat's top.
   * - `leftBrakeLever`, `rightBrakeLever`: hinges that squeeze each lever up.
   * - `seatFold`: the hinge lifting the seat about its rear edge.
   * - `frontLeftWheelSpin` and the three like it: the wheels' cranks.
   */
  export type RollatorAffordance =
    | Affordance
    | "seat"
    | "leftBrakeLever"
    | "rightBrakeLever"
    | "seatFold"
    | "frontLeftWheelSpin"
    | "rearLeftWheelSpin"
    | "frontRightWheelSpin"
    | "rearRightWheelSpin";

  /**
   * The rollator's sizes in metres, its mass in kilograms and its travels in
   * degrees. `height` is the grips' top, `width` the outer faces of the wheels
   * and `depth` the wheelbase over the tyres; the handles run back past it.
   * `brakeTravel` is a lever's squeeze and `seatFoldTravel` the seat's lift.
   */
  export type RollatorDimension =
    | "height"
    | "width"
    | "depth"
    | "diameter"
    | "wheelDiameter"
    | "wheelWidth"
    | "seatHeight"
    | "seatDepth"
    | "gripLength"
    | "brakeTravel"
    | "seatFoldTravel"
    | "mass";

  /** The admitted settings and optional model ID. */
  export interface IParams {
    location: IAutoMovieCompilerLocation;
    id?: string;
    variant?: "standard";
    height?: number;
    depth: number;
    diameter: number;
    wheelWidth: number;
    model?: AutoMovieArchetypeMobilityAid.Model;
  }

  /** The rollator's settings; every dimension is authored. */
  export interface IRollatorParams extends Record<RollatorDimension, number> {
    location: IAutoMovieCompilerLocation;
    id?: string;
    variant: "rollator";
  }

  /** One authored rollator, in metres and kilograms; not measured. */
  export const ROLLATOR_REFERENCE = {
    height: 0.9,
    width: 0.6,
    depth: 0.68,
    diameter: 0.025,
    wheelDiameter: 0.2,
    wheelWidth: 0.035,
    seatHeight: 0.56,
    seatDepth: 0.22,
    gripLength: 0.13,
    brakeTravel: 10,
    seatFoldTravel: 80,
    mass: 7,
  } as const satisfies Readonly<Record<RollatorDimension, number>>;
}
