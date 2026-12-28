import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { HAIRBRUSH_PADDLE_BUILD } from "../../../internal/hair-care/HAIRBRUSH_PADDLE_BUILD";
import { HAIRBRUSH_ROUND_BUILD } from "../../../internal/hair-care/HAIRBRUSH_ROUND_BUILD";
import { HAIRDRYER_BUILD } from "../../../internal/hair-care/HAIRDRYER_BUILD";
import { HAIR_CARE_COLORS } from "../../../internal/hair-care/HAIR_CARE_COLORS";
import { HAIR_CARE_DRESS } from "../../../internal/hair-care/HAIR_CARE_DRESS";
import { HAIR_CARE_REFERENCE } from "../../../internal/hair-care/HAIR_CARE_REFERENCE";
import { HAIR_CARE_UNITS } from "../../../internal/hair-care/HAIR_CARE_UNITS";
import { createHairbrush } from "../../../internal/hair-care/createHairbrush";
import { createHairdryer } from "../../../internal/hair-care/createHairdryer";
import { detailHairCare } from "../../../internal/hair-care/detailHairCare";
import { declareHairbrushPart } from "../../../internal/household-parts/declareHairbrushPart";
import { declareHairdryerPart } from "../../../internal/household-parts/declareHairdryerPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a paddle or round hairbrush and a pistol-grip hairdryer. */
export namespace AutoMovieArchetypeHairCare {
  /**
   * Declare a hair-care tool resting on the floor at Y zero.
   *
   * A `hairbrush` lies along `+Z` from its handle's butt: a paddle on its back
   * with its bristles up, a round one on its butt and bristles. The `hairdryer`
   * stands on its handle with its nozzle toward `+Z`.
   *
   * @param params The required kind, source location, optional scene ID and
   *   that kind's authored dimensions; a brush also states its `head`.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypeHairCare.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHairCare.Affordance,
    AutoMovieArchetypeHairCare.Dimension
  > {
    const model = params.kind === "hairbrush"
      ? createHairbrush(params, seed)
      : createHairdryer(params, seed);
    return dressModel(model, detail, HAIR_CARE_DRESS, () =>
      detailHairCare(model, params),
    );
  }

  /**
   * The two kinds of tool:
   *
   * - `hairbrush`: a paddle or round brush.
   * - `hairdryer`: a handheld dryer.
   */
  export type Kind = "hairbrush" | "hairdryer";

  /**
   * Places and controls:
   *
   * - `grip`: the handle.
   * - `bristleFace`: the brush's working face, facing up.
   * - `powerSwitch`: the dryer's switch, sliding up the front of its handle.
   * - `powerSwitchPush`: the switch's front face, which the thumb pushes, moving
   *   with it.
   * - `nozzle`: the air outlet, pointing along `+Z`.
   * - `cordTail`: where the cord leaves the handle's foot.
   */
  export type Affordance =
    | "grip"
    | "bristleFace"
    | "powerSwitch"
    | "powerSwitchPush"
    | "nozzle"
    | "cordTail";

  /** A round brush's measurements, metres except `mass` in kilograms. */
  export type RoundBrushDimension =
    | "handleLength"
    | "handleWidth"
    | "handleThickness"
    | "headLength"
    | "headWidth"
    | "bristleLength"
    | "mass";

  /** A paddle brush's measurements, which add the paddle's thickness. */
  export type PaddleDimension = RoundBrushDimension | "headThickness";

  /** The dryer's measurements, metres except `mass` in kilograms. */
  export type DryerDimension =
    | "bodyDiameter"
    | "bodyLength"
    | "nozzleDiameter"
    | "nozzleLength"
    | "handleLength"
    | "handleWidth"
    | "handleDepth"
    | "switchTravel"
    | "mass";

  /**
   * Every measurement of either kind:
   *
   * - `handleLength`, `handleWidth`, `handleThickness`, `handleDepth`: the
   *   handle.
   * - `headLength`, `headWidth`, `headThickness`, `bristleLength`: the brush
   *   head; a round head's width is its barrel's diameter.
   * - `bodyDiameter`, `bodyLength`, `nozzleDiameter`, `nozzleLength`: the
   *   dryer's housing and nozzle.
   * - `switchTravel`: how far the switch slides.
   * - `mass`: the whole tool.
   *
   * The rest may be left out:
   *
   * - `bristleRadius`: a bristle's radius, one millimetre by default.
   * - `bristleSpacing`: from one bristle of a paddle's column to the next, 0.08 of
   *   the head's length by default.
   * - `handleSetback`: from the dryer's intake to the middle of its handle, 0.3 of
   *   the housing's length by default.
   * - `motorMass`: the motor's part of the dryer's mass in kilograms, 0.35 of it
   *   by default.
   */
  export type Dimension =
    | PaddleDimension
    | DryerDimension
    | "bristleRadius"
    | "bristleSpacing"
    | "handleSetback"
    | "motorMass";

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HAIR_CARE_UNITS;

  /** No kind has a measured range; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { hairbrush: {}, hairdryer: {} };

  /** One layout of each brush head and of the dryer. */
  export interface IReference {
    /** One paddle brush, which stands for the kind. */
    readonly hairbrush: Readonly<Record<PaddleDimension, number>> & {
      readonly head: "paddle";
    };

    /** One round brush. */
    readonly round: Readonly<Record<RoundBrushDimension, number>> & {
      readonly head: "round";
    };

    /** One dryer. */
    readonly hairdryer: Readonly<Record<DryerDimension, number>>;
  }

  /**
   * One layout for each, for display and for callers without a measured
   * specimen. The paddle brush's length, head and width and the round brush's
   * barrel are makers'; every other figure is an estimate. Pass it, or your
   * own, to {@link create}.
   */
  export const REFERENCE: IReference = HAIR_CARE_REFERENCE;

  /** Source position and optional scene ID of any kind. */
  export interface IShared {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `hairCare`. */
    id?: string;
  }

  /** A paddle brush's parameters. */
  export interface IPaddleParams
    extends IShared, Record<PaddleDimension, number> {
    /** How it is made, over {@link PADDLE_BUILD}. */
    build?: Partial<IPaddleBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<PaddleColored, string>>>;

    /** Selects the brush. */
    kind: "hairbrush";

    /** A flat cushioned paddle. */
    head: "paddle";
    /** A bristle's radius, metres. */
    bristleRadius?: number;
    /** From one bristle of a column to the next, metres. */
    bristleSpacing?: number;
    /**
     * Bristles in each column across the cushion, from `-X` to `+X`; seven
     * columns of 5, 7, 9, 9, 9, 7 and 5 when left out.
     *
     * @minItems 1
     */
    bristleField?: readonly number[];
  }

  /** A round brush's parameters. */
  export interface IRoundParams
    extends IShared, Record<RoundBrushDimension, number> {
    /** How it is made, over {@link ROUND_BUILD}. */
    build?: Partial<IRoundBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<RoundColored, string>>>;

    /** Selects the brush. */
    kind: "hairbrush";

    /** A round barrel with bristles all round. */
    head: "round";
    /** A bristle's radius, metres. */
    bristleRadius?: number;
    /**
     * Rings of bristles along the barrel; 8 when left out.
     *
     * @type uint32
     * @minimum 2
     */
    rings?: number;
    /**
     * Bristles of each ring; 12 when left out.
     *
     * @type uint32
     * @minimum 1
     */
    ringBristles?: number;
  }

  /** Either brush's parameters. */
  export type IBrushParams = IPaddleParams | IRoundParams;

  /** The dryer's parameters. */
  export interface IDryerParams
    extends IShared, Record<DryerDimension, number> {
    /** How it is made, over {@link DRYER_BUILD}. */
    build?: Partial<IDryerBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<DryerColored, string>>>;

    /** Selects the dryer. */
    kind: "hairdryer";
    /** From the intake to the middle of the handle, metres. */
    handleSetback?: number;
    /** The motor's part of the mass, kilograms. */
    motorMass?: number;
  }

  /** Any kind's parameters. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & (IBrushParams | IDryerParams);

  /** How a dryer is made: shares of the named size, and colours. */
  export interface IDryerBuild {
    /** Diameter of the housing at its intake, of its greatest. */
    intake: number;

    /** Bore of the intake, of the housing's greatest diameter. */
    intakeBore: number;

    /** Bore of the housing, of its greatest diameter. */
    bore: number;

    /** Where the housing reaches its greatest diameter, of its length from the intake. */
    shoulder: number;

    /** Where it begins to narrow toward the nozzle, of its length. */
    narrowing: number;

    /** Bore of the nozzle at its root, of its diameter there. */
    nozzleBore: number;

    /** Diameter of the nozzle's tip, of its root's. */
    tip: number;

    /** Bore of its tip, of its root's diameter. */
    tipBore: number;

    /** Diameter of the motor, of the housing's. */
    motor: number;

    /** Where the motor ends, of the housing's length. */
    motorEnd: number;

    /** Where grille and motor begin, of the housing's length. */
    grilleBack: number;

    /** Diameter of the grille's ring, of the housing's. */
    grilleRing: number;

    /** How far its spokes reach, of the way to the housing's side. */
    grilleReach: number;

    /** Radius of the ring's wire, of the housing's. */
    grilleWire: number;

    /** Radius of a spoke, of the housing's. */
    spokeWire: number;

    /** How many spokes the grille has. */
    spokes: number;

    /** The cut of the handle's edges, of its width. */
    corner: number;

    /** How far the handle goes up into the housing, of the housing's radius. */
    root: number;

    /** Height of the switch's middle, of the handle's length. */
    switchPlace: number;

    /** Width of the switch, of the handle's. */
    switchWidth: number;

    /** Height of the switch, of the handle's length. */
    switchHeight: number;

    /** How far the switch stands out, of the handle's depth. */
    switchDepth: number;
  }

  /** The making of a dryer whose author states none. The sizes are estimates that an author can state over. */
  export const DRYER_BUILD: Readonly<IDryerBuild> = HAIRDRYER_BUILD;

  /** How a paddle brush is made, in shares of the named size. */
  export interface IPaddleBuild {
    /** How far the handle goes into the head, of the head's length. */
    neck: number;

    /** The cushion's width and length, of the head's. */
    cushion: number;

    /** How high the cushion rises over the head, of the head's thickness. */
    dome: number;

    /** Distance between the outer columns of bristles, of the head's width. */
    field: number;

    /** Length of the working face, of the head's. */
    face: number;
  }

  /** The making of a paddle brush whose author states none. The sizes are estimates that an author can state over. */
  export const PADDLE_BUILD: Readonly<IPaddleBuild> = HAIRBRUSH_PADDLE_BUILD;

  /** How a round brush is made, in shares of the named size. */
  export interface IRoundBuild {
    /** Where the first ring of bristles stands along the barrel, of its length. */
    first: number;

    /** Where the last ring stands, of its length. */
    last: number;

    /** Where a bristle begins inside the barrel, of its radius. */
    root: number;
  }

  /** The making of a round brush whose author states none. The sizes are estimates that an author can state over. */
  export const ROUND_BUILD: Readonly<IRoundBuild> = HAIRBRUSH_ROUND_BUILD;

  /**
   * What of a paddle brush has a color of its own:
   *
   * - `handle`: the handle.
   * - `bristle`: the bristles.
   * - `head`: the head.
   * - `cushion`: the cushion.
   */
  export type PaddleColored = "handle" | "bristle" | "head" | "cushion";

  /**
   * What of a round brush has a color of its own:
   *
   * - `handle`: the handle.
   * - `bristle`: the bristles.
   * - `barrel`: the barrel.
   */
  export type RoundColored = "handle" | "bristle" | "barrel";

  /**
   * What of a dryer has a color of its own:
   *
   * - `body`: the housing and the handle.
   * - `dark`: the nozzle, the motor and the grille.
   * - `switch`: the switch.
   */
  export type DryerColored = "body" | "dark" | "switch";

  /** The colors of each kind, as `#rrggbb`. */
  export interface IColors {
    /** A paddle brush. */
    paddle: Readonly<Record<PaddleColored, string>>;

    /** A round brush. */
    round: Readonly<Record<RoundColored, string>>;

    /** A dryer. */
    hairdryer: Readonly<Record<DryerColored, string>>;
  }

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<IColors> = HAIR_CARE_COLORS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      hairbrush: true,
      hairdryer: true,
    }),
  } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, making, colors and mass of a paddle brush. */
  export interface IPaddlePartParams
    extends Readonly<Partial<Record<Exclude<PaddleDimension, "mass">, PartMeasure>>> {
    /** Selects a brush, also when absent. */
    readonly kind?: "hairbrush";

    /** A flat cushioned paddle, also when absent. */
    readonly head?: "paddle";

    /** How it is made, over {@link PADDLE_BUILD}. */
    readonly build?: Readonly<Partial<IPaddleBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<PaddleColored, string>>>;

    /** A bristle's radius, metres; one millimetre when absent. */
    readonly bristleRadius?: PartMeasure;

    /** From one bristle of a column to the next, metres; 0.08 of `headLength` when absent. */
    readonly bristleSpacing?: PartMeasure;

    /**
     * Bristles in each column across the cushion, from `-X` to `+X`; seven columns of 5, 7, 9,
     * 9, 9, 7 and 5 when absent.
     *
     * @minItems 1
     */
    readonly bristleField?: readonly number[];

    /** Mass, kilograms. Absent, the brush of {@link REFERENCE} has its own and any other one weighs by its materials. */
    readonly kg?: number;
  }

  /** Sizes, making, colors and mass of a round brush. */
  export interface IRoundPartParams
    extends Readonly<Partial<Record<Exclude<RoundBrushDimension, "mass">, PartMeasure>>> {
    /** Selects a brush, also when absent. */
    readonly kind?: "hairbrush";

    /** A round barrel with bristles all round. */
    readonly head: "round";

    /** How it is made, over {@link ROUND_BUILD}. */
    readonly build?: Readonly<Partial<IRoundBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<RoundColored, string>>>;

    /** A bristle's radius, metres; one millimetre when absent. */
    readonly bristleRadius?: PartMeasure;

    /**
     * Rings of bristles along the barrel; 8 when absent.
     *
     * @type uint32
     * @minimum 1
     */
    readonly rings?: number;

    /**
     * Bristles of each ring; 12 when absent.
     *
     * @type uint32
     * @minimum 1
     */
    readonly ringBristles?: number;

    /** Mass, kilograms. Absent, the brush of {@link REFERENCE} has its own and any other one weighs by its materials. */
    readonly kg?: number;
  }

  /** Sizes, making, colors and mass of a dryer. */
  export interface IDryerPartParams
    extends Readonly<Partial<Record<Exclude<DryerDimension, "mass">, PartMeasure>>> {
    /** Selects the dryer. */
    readonly kind: "hairdryer";

    /** How it is made, over {@link DRYER_BUILD}. */
    readonly build?: Readonly<Partial<IDryerBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<DryerColored, string>>>;

    /** From the intake to the middle of the handle, metres; 0.3 of `bodyLength` when absent. */
    readonly handleSetback?: PartMeasure;

    /** Measured mass of the motor, kilograms; by its size when absent. */
    readonly motorMass?: number;

    /** Mass, kilograms. Absent, the dryer of {@link REFERENCE} has its own and any other one weighs by its materials. */
    readonly kg?: number;
  }

  /** What any kind is made of as a part. */
  export type IPartParams = IPaddlePartParams | IRoundPartParams | IDryerPartParams;

  /**
   * Declare a hair-care tool on the origin.
   *
   * - `hairbrush` lies along `+Z` from the butt of its handle, with its `grip` and its
   *   `bristleFace` up: a paddle on its back, a round one on its butt and its first ring.
   * - `hairdryer` stands on its handle, which is its `grip`, with its `nozzle` toward `+Z` and the
   *   `cordTail` under it. `powerSwitch` slides up, and `powerSwitchPush` goes with it.
   *
   * @param params The kind and what differs from {@link REFERENCE} and the making.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return params.kind === "hairdryer"
      ? declareHairdryerPart(params, REFERENCE.hairdryer, DRYER_BUILD)
      : declareHairbrushPart(params, REFERENCE, { paddle: PADDLE_BUILD, round: ROUND_BUILD });
  }
}
