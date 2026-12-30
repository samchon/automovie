import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { declareRollatorPart } from "../../../internal/aid-parts/declareRollatorPart";
import { declareWalkingFramePart } from "../../../internal/aid-parts/declareWalkingFramePart";
import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import type { IMobilityAidInputs } from "../../../internal/mobility-aid-geometry/IMobilityAidInputs";
import { MOBILITY_AID_DRESSES } from "../../../internal/mobility-aid-geometry/MOBILITY_AID_DRESSES";
import { MOBILITY_AID_MODELS } from "../../../internal/mobility-aid-geometry/MOBILITY_AID_MODELS";
import { MOBILITY_AID_UNITS } from "../../../internal/mobility-aid-geometry/MOBILITY_AID_UNITS";
import { ROLLATOR_BUILD as ROLLATOR_MADE } from "../../../internal/mobility-aid-geometry/ROLLATOR_BUILD";
import { ROLLATOR_COLORS as ROLLATOR_PAINT } from "../../../internal/mobility-aid-geometry/ROLLATOR_COLORS";
import { WALKER_BANDS } from "../../../internal/mobility-aid-geometry/WALKER_BANDS";
import { WALKER_FRAME_BUILD } from "../../../internal/mobility-aid-geometry/WALKER_FRAME_BUILD";
import { WALKER_FRAME_COLORS } from "../../../internal/mobility-aid-geometry/WALKER_FRAME_COLORS";
import { WALKER_HANDLE_HEIGHTS } from "../../../internal/mobility-aid-geometry/WALKER_HANDLE_HEIGHTS";
import { createRollatorArchetype } from "../../../internal/mobility-aid-geometry/createRollatorArchetype";
import { createWalkerArchetype } from "../../../internal/mobility-aid-geometry/createWalkerArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a walking frame that folds, or a four-wheeled rollator. */
export namespace AutoMovieArchetypeWalker {
  /**
   * A walking frame on two front wheels and two rear feet with a paired
   * hand-grip, a central floor reference and sides that fold in; or, with
   * `variant: "rollator"`, a four-wheeled rollator with front wheels that swivel,
   * squeeze brake levers and a folding seat. Use `detail: "high"` to show the
   * moulded grips, the wheels' hubs and webs, the ferrules and the tube locks.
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
    const { detail, ...own } = params;
    return own.variant === "rollator"
      ? dressModel(
          createRollatorArchetype(own, seed),
          detail,
          MOBILITY_AID_DRESSES.rollator,
        )
      : dressModel(
          createWalkerArchetype(own, seed),
          detail,
          MOBILITY_AID_DRESSES.walker,
        );
  }

  /**
   * The walking frame, or with `variant: "rollator"` the rollator, as a composable part. Its
   * sizes are those of {@link REFERENCE}, and of {@link BANDS} and the middle of
   * {@link HANDLE_HEIGHTS} for a frame, where the author states no other.
   *
   * It stands as {@link create} stands it, with the same places and controls. A frame also
   * bears on `leftFoot` and `rightFoot`, and each wheel rolls on a band that is named after it.
   * A reference mass holds for the reference sizes, and any other walker weighs by its matter
   * unless `kg` states it.
   */
  export function part(params: IFramePartParams | IRollatorPartParams = {}): IAutoMoviePartAssembly {
    return params.variant === "rollator"
      ? declareRollatorPart(params, ROLLATOR_REFERENCE)
      : declareWalkingFramePart(params, REFERENCE.standard);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** What both walkers take beside their sizes. */
  export interface IWalkerPartParams {
    /** Wall of the tubes, metres; an estimate when absent. */
    readonly tubeWall?: PartMeasure;

    /** Mass of the whole walker, kilograms. */
    readonly kg?: number;
  }

  /** What differs from the published walking frame, metres. */
  export interface IFramePartParams
    extends
      IWalkerPartParams,
      Readonly<
        Partial<
          Record<
            "height" | "width" | "depth" | "diameter" | "wheelWidth" | "wheelDiameter",
            PartMeasure
          >
        >
      > {
    /** The frame, which is also what an absent one means. */
    readonly variant?: "standard";

    /** The maker's frame that gives the handle height and the mass; `adult` when absent. */
    readonly model?: Model;
    readonly build?: Readonly<Partial<IFrameBuild>>;
  }

  /** What differs from {@link ROLLATOR_REFERENCE}, metres and degrees. */
  export interface IRollatorPartParams
    extends
      IWalkerPartParams,
      Readonly<
        Partial<Record<Exclude<RollatorDimension, "mass">, PartMeasure>>
      > {
    readonly variant: "rollator";

    readonly build?: Readonly<Partial<IRollatorBuild>>;
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = IMobilityAidInputs.Dimension;

  /**
   * The affordance ids. The frame stands on four legs with its open back toward
   * `-Z`, where the user stands, and its front bar on `+Z`:
   *
   * - `leftGrip`, `rightGrip`: the side rails' tops on `+X` and `-X` at the
   *   handle `height`. The aperture is the tube `diameter` times `build.grip`.
   *   Each joins the front and rear tubes, framed at its middle with `+Y`
   *   up and `+X` along `+Z`; any turn about it is the same grasp.
   * - `tip`: the floor reference at the model's origin, between the legs, a
   *   surface whose `+Y` points down onto the floor.
   * - `leftFold`, `rightFold`: each side frame turning in about its front leg
   *   until both lie behind the front bar. A side that stands open is held until
   *   the channel `leftRelease` or `rightRelease`, which stands for its button,
   *   is above 0, and locks again when it is unfolded.
   * - `leftWheelSpin`, `rightWheelSpin`: the front wheels' cranks.
   */
  export type Affordance =
    | GripAffordance
    | "leftFold"
    | "rightFold"
    | "leftWheelSpin"
    | "rightWheelSpin";

  /** What the frame and the rollator are held by and stand on. */
  export type GripAffordance = "leftGrip" | "rightGrip" | "tip";

  /**
   * The rollator's affordance ids:
   *
   * - `leftGrip`, `rightGrip`, `tip`: as on the frame.
   * - `seat`: midpoint of the folding seat's top edge nearest the walker user.
   *   The seated person faces model `-Z`. The surface extends toward model `+Z`.
   * - `leftBrakeLever`, `rightBrakeLever`: hinges that squeeze each lever up and
   *   hold the rear wheel on its side.
   * - `leftBrakeLeverPush`, `rightBrakeLeverPush` follow the underside of each lever.
   * - `seatFold` lifts the seat about its rear edge.
   * - `frontLeftWheelSpin` and the three like it: the wheels' cranks.
   * - `frontLeftSwivel`, `frontRightSwivel`: the front forks, which turn without
   *   end about their upright pins and steer it.
   */
  export type RollatorAffordance =
    | GripAffordance
    | "frontLeftSwivel"
    | "frontRightSwivel"
    | "seat"
    | "leftBrakeLever"
    | "rightBrakeLever"
    | "leftBrakeLeverPush"
    | "rightBrakeLeverPush"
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

  /** One maker's frame, or an author's own by `sizes`. */
  export type IParams = IPublishedParams | ISpecimenParams;

  /** What both frames take from the author. */
  export interface IFrameParams extends AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    id?: string;

    /** The frame, which is also what an absent one means. */
    variant?: "standard";
    depth: number;

    /** The tubes' diameter. */
    diameter: number;
    wheelWidth: number;

    /** How it is made; what is absent is as in {@link FRAME_BUILD}. */
    build?: Partial<IFrameBuild>;

    /** What differs from {@link FRAME_COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<FrameColored, string>>>;
  }

  /** A published model at one handle height. */
  export interface IPublishedParams extends IFrameParams {
    sizes?: "published";
    height?: number;
    model?: Model;
  }

  /** A frame of the author's sizes. */
  export interface ISpecimenParams extends IFrameParams {
    sizes: "specimen";
    height: number;
    width: number;
    wheelDiameter: number;
    mass: number;
    model?: never;
  }

  /** How the frame is made. */
  export interface IFrameBuild {
    /**
     * How far each side turns in, degrees. The two differ, so that one side comes
     * to lie behind the other.
     */
    fold: IFold;

    /** Diameter of the hand grips, of the frame's tube. */
    grip: number;
  }

  /** The turn of the left and of the right side. */
  export interface IFold {
    left: number;
    right: number;
  }

  /** The frame's build; its sizes are estimates. */
  export const FRAME_BUILD: Readonly<IFrameBuild> = WALKER_FRAME_BUILD;

  /** What has a color of its own on the frame: its tubes, its grips and its wheels. */
  export type FrameColored = "frame" | "grips" | "wheels";

  /** The authored colors of a frame whose author states none. */
  export const FRAME_COLORS: Readonly<Record<FrameColored, string>> =
    WALKER_FRAME_COLORS;

  /**
   * What has a color of its own on the rollator: the `frame` with its forks and
   * axles, the `crowns` of the front forks, the `grips`, the brake `levers`, the
   * `seat`, and the `tyres` and `rims` of the wheels.
   */
  export type RollatorColored =
    | "frame"
    | "crowns"
    | "grips"
    | "levers"
    | "seat"
    | "tyres"
    | "rims";

  /** The authored colors of a rollator whose author states none. */
  export const ROLLATOR_COLORS: Readonly<Record<RollatorColored, string>> =
    ROLLATOR_PAINT;

  /** The rollator's settings; the author states every dimension. */
  export interface IRollatorParams
    extends
      Record<RollatorDimension, number>,
      AutoMovieArchetypeDetail.IOptions {
    location?: IAutoMovieCompilerLocation;
    id?: string;
    variant: "rollator";

    /** How it is made; what is absent is as in {@link ROLLATOR_BUILD}. */
    build?: Partial<IRollatorBuild>;

    /** What differs from {@link ROLLATOR_COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<RollatorColored, string>>>;
  }

  /** How a rollator is made. */
  export interface IRollatorBuild {
    /** Diameter of a hand grip, of the tubes'. */
    grip: number;

    /** Diameter of the thin rods, of the tubes': levers, axles and forks. */
    rod: number;

    /** Diameter of the crown on a front fork's pin, of the tubes'. */
    crown: number;

    /** Height of that crown, in tube diameters. */
    crownRise: number;

    /** From a wheel's inner face in to the middle of the frame's tubes, in tube diameters. */
    inset: number;

    /** The brake levers. */
    lever: ILever;

    /** How far a lever's bracket stands behind the rear post, in tube diameters. */
    leverBehind: number;

    /** How far a grip begins behind the rear post, in tube diameters. */
    gripBehind: number;

    /** Diameter of a wheel's rim, of the wheel's; its tyre stands round it. */
    rim: number;

    /** Width of that rim, of the wheel's. */
    rimWidth: number;

    /** How far an axle reaches into its wheel, of the wheel's width. */
    axle: number;

    /** Thickness of the seat, in tube diameters. */
    seat: number;

    /** How far the seat's rear edge lies before the rear posts, in tube diameters. */
    seatAhead: number;

    /** Bevel of the seat, in tube diameters. */
    seatBevel: number;

    /** How far a front axle trails behind its fork's pin, of the wheel's diameter. */
    trail: number;
  }

  /** A brake lever hung under a grip. */
  export interface ILever {
    /** How deep it hangs under the grip's middle, in tube diameters. */
    drop: number;

    /** How far it runs under the grip, of the grip's length. */
    reach: number;

    /** The share of its squeeze from which it holds its rear wheel. */
    stop: number;
  }

  /** The rollator's build; its sizes are estimates. */
  export const ROLLATOR_BUILD: Readonly<IRollatorBuild> = ROLLATOR_MADE;

  /** One rollator, in metres and kilograms. Its sizes are estimates. */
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

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    variant: kindsOf<NonNullable<(IParams | IRollatorParams)["variant"]>>({
      standard: true,
      rollator: true,
    }),
  } as const;

  /**
   * Reference specimen measurements for each variant, for display and for
   * callers without a measured walker or rollator.
   */
  export const REFERENCE: Readonly<{
    standard: Readonly<Pick<IFrameParams, "diameter" | "depth" | "wheelWidth">>;
    rollator: Readonly<Record<RollatorDimension, number>>;
  }> = {
    standard: { diameter: 0.027, depth: 0.4572, wheelWidth: 0.024 },
    rollator: ROLLATOR_REFERENCE,
  };

  /**
   * The frames read: Drive Medical's deluxe two-button folding walker, `adult`
   * (10210-1, 10210-4ASM) and `junior` (10211-4ASM).
   */
  export type Model = IMobilityAidInputs.Model;

  /**
   * Each model whole: the adult walker 7.5 lb and the junior 7 lb, the sheet's
   * weights in the order of its item rows
   * (https://shop.drivemedical.com/us/en/products/mobility/walkers/push-button/deluxe-folding-walker-two-button-with-5-wheels/p/10210-1/downloadPdf).
   */
  export const MODELS: Readonly<Record<Model, IMobilityAidInputs.Figures>> =
    MOBILITY_AID_MODELS.walker;

  /**
   * Each model's own handle height range, metres: the sheet's 32 to 39 in for the
   * adult and 25 to 32.25 in for the junior.
   */
  export const HANDLE_HEIGHTS: Readonly<Record<Model, IAutoMovieModelBand>> =
    WALKER_HANDLE_HEIGHTS;

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    MOBILITY_AID_UNITS;

  /** The published frame's dimensions, beside its model's height and mass. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>> =
    WALKER_BANDS;
}
