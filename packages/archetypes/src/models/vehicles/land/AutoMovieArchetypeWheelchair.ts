import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareWheelchairPart } from "../../../internal/part-templates/land/declareWheelchairPart";

import type { WHEELCHAIR_SHEET_ROWS } from "../../../internal/mobility-aid-geometry/WHEELCHAIR_SHEET_ROWS";
import type { WheelchairSheetModel } from "../../../internal/mobility-aid-geometry/WheelchairSheetModel";
import { WHEELCHAIR_RECIPE_KINDS } from "../../../internal/wheeled-carriages/WHEELCHAIR_RECIPE_KINDS";
import { WHEELCHAIR_RECIPE_MODELS } from "../../../internal/wheeled-carriages/WHEELCHAIR_RECIPE_MODELS";
import { WHEELCHAIR_RECIPE_RANGES } from "../../../internal/wheeled-carriages/WHEELCHAIR_RECIPE_RANGES";
import { WHEELCHAIR_RECIPE_UNITS } from "../../../internal/wheeled-carriages/WHEELCHAIR_RECIPE_UNITS";
import { WHEELCHAIR_REFERENCE } from "../../../internal/wheeled-carriages/WHEELCHAIR_REFERENCE";
import { createWheelchairArchetype } from "../../../internal/wheeled-carriages/createWheelchairArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a manual wheelchair, driven by its rider or pushed from behind. */
export namespace AutoMovieArchetypeWheelchair {
  /**
   * A manual wheelchair: a self-propelled chair on large rear wheels with
   * handrims, or an attendant-propelled transport chair on small ones, each
   * with its seat, back, armrests, footplates and push handles.
   *
   * The chair stands on its wheels with the middle of its rear axle over the
   * origin's line and its seat's front toward `+Z`: the origin is on the floor
   * under the middle of the seat's rear edge. Its outline reads as a wheelchair
   * by the parts a diffusion model needs: the two big spoked rear wheels, whose
   * handrims stand at the overall width, the small front casters, the seat and
   * its reclined back, the armrests and the push handles rising behind. Each rear
   * wheel spins on a hinge about its axle, and a self-propelled chair's handrim,
   * the wheel a hand turns, rides it, so a hand on the rim goes round with the
   * wheel. Each front caster turns about its pin and rolls in its fork.
   *
   * @param params The kind, its read model or `specimen` for a chair of the
   *   author's own sizes, and any dimension the author states.
   * @param seed The seed that picks the model and draws the footrest's reach
   *   and any overall length its row gives as a range.
   * @returns The declaration with its joints and contact sites.
   */
  export function create(
    params: AutoMovieArchetypeWheelchair.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeWheelchair.Affordance,
    AutoMovieArchetypeWheelchair.Dimension
  > {
    return createWheelchairArchetype(params, seed);
  }

  /**
   * The kinds:
   *
   * - `selfPropelled`: a self-propelled chair on 24-inch rear wheels with
   *   handrims, unless `handrims` takes them off.
   * - `transport`: a transport chair on 14-inch rear wheels, pushed by an
   *   attendant.
   */
  export type Kind = "selfPropelled" | "transport";

  /** Every kind. */
  export const KINDS: readonly Kind[] = WHEELCHAIR_RECIPE_KINDS;

  /** Depth of a footplate fore and aft where `plateDepth` states none, metres. */
  export const PLATE: number = WHEELCHAIR_REFERENCE.chair.plateDepth!;

  /**
   * The seat plane's tilt from level, degrees: 6 on every model of the maker's
   * sheet (Karma Medical 2025 manual wheelchair specification, p. 66).
   */
  export const SEAT_PLANE: number = WHEELCHAIR_REFERENCE.chair.seatTilt!;

  /** Handrim diameter where `rimDiameter` states none, metres. */
  export const RIM: number = WHEELCHAIR_REFERENCE.rims.rimDiameter!;

  /**
   * The affordance ids:
   *
   * - `seat`: the seat's front edge, facing forward.
   * - `leftGrip`, `rightGrip`: the push handles behind the back.
   * - `leftArm`, `rightArm`: the armrests, pressed on to rise or held.
   * - `leftFootplate`, `rightFootplate`: the footplates.
   * - `leftSpin`, `rightSpin`: each rear wheel's roll about its axle, a positive
   *   travel rolling it forward.
   * - `leftRimGrip`, `rightRimGrip`: the handrims, riding their wheels, where the chair has them.
   * - `leftCasterSwivel`, `rightCasterSwivel`: each front caster's turn about its
   *   upright pin, without a stop; at rest it trails the chair going
   *   forward.
   * - `leftCasterSpin`, `rightCasterSpin`: each caster's roll, riding its swivel.
   * - `leftWheelLock`, `rightWheelLock`, with `wheelLocks`: each lock lever. At
   *   rest the wheel is free; a positive travel pushes the lever's top forward
   *   and ends where its shoe bears on the tyre, the locked state,
   *   which holds that wheel.
   * - `leftWheelLockGrip`, `rightWheelLockGrip`: the sleeve on each lever's
   *   top, `+X` along it and `+Y` rearward to the palm that pushes it.
   * - `footplateHingeLeft`, `footplateHingeRight`, with `swingAwayFootplates`:
   *   each footplate and its hanger, a positive travel swinging them outward
   *   until they stand beside the seat's front.
   * - `leftArmRelease`, `rightArmRelease`, with `removableArmrests`: each
   *   armrest, a positive travel lifting it until its posts have left the
   *   sockets on the seat's side.
   */
  export type Affordance =
    | "leftWheelLock"
    | "rightWheelLock"
    | "leftWheelLockGrip"
    | "rightWheelLockGrip"
    | "footplateHingeLeft"
    | "footplateHingeRight"
    | "leftArmRelease"
    | "rightArmRelease"
    | "seat"
    | "leftGrip"
    | "rightGrip"
    | "leftArm"
    | "rightArm"
    | "leftFootplate"
    | "rightFootplate"
    | "leftSpin"
    | "rightSpin"
    | "leftRimGrip"
    | "rightRimGrip"
    | "leftCasterSwivel"
    | "rightCasterSwivel"
    | "leftCasterSpin"
    | "rightCasterSpin";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `seatWidth`, `seatDepth`: the seat's nominal width and depth.
   * - `seatHeight`: the seat surface's height at its front edge.
   * - `backHeight`: the backrest's height; `backAngle` its recline from upright,
   *   degrees.
   * - `armHeight`: the armrests above the seat.
   * - `footDrop`: the footplates below the seat.
   * - `wheelDiameter`, `casterDiameter`: the rear wheels and the front casters.
   * - `length`, `width`, `height`: the overall sizes, the width across the rear
   *   wheels and the height at the push handles.
   * - `mass`: the total mass, kilograms.
   *
   * No sheet prints the rest. Each holds an estimated size, or the source its
   * constant cites, until the author states another:
   *
   * - `seatTilt`: the seat's fall to the rear, degrees, 0 for a level one.
   * - `seatThickness`, `backThickness`: the upholstery's.
   * - `plateDepth`, `plateThickness`: a footplate's.
   * - `frameTube`, `frameWall`: the frame's tubes and their wall; `hangerTube` the
   *   thinner ones of the hangers and the folding cross.
   * - `gripDiameter`, `gripLength`: the push handles'.
   * - `armThickness`: the armrest pads'.
   * - `tyreWidth`, `tyreDepth`, `wheelRim`: a rear wheel's tyre along the axle and
   *   from its tread to the rim, and the rim's depth.
   * - `hubDiameter`, `hubLength`, `axleDiameter`, `spokeDiameter`: its middle.
   * - `casterWidth`, `casterTrail`, `casterRise`, `casterLeg`: a caster's tread, how
   *   far its axle trails its pin, the room over it for the fork's crown, and a fork
   *   leg's thickness; `casterSetback` how far the pin stands behind the seat's
   *   front edge.
   * - `armRear`, `armFront`: how far along the seat's depth an armrest's two posts stand,
   *   as shares of it.
   * - `rimDiameter`, `rimTube`, `rimGap`, `rimStay`: a handrim's hoop, its tube, the clear
   *   way from the wheel and the thickness of the stays that hold it.
   * - `lockReach`, `lockThrow`, `lockShoe`, `lockRise`, `lockGrip`,
   *   `lockGripLength`, with `wheelLocks`: from a lever's pivot to its shoe, the way
   *   the shoe goes to the tyre, the shoe's diameter, the lever's top above the
   *   seat's edge, and its sleeve. `lockLever`, `lockBracket`: the thickness of the lever
   *   and of the bar that carries it.
   * - `postDiameter`, `postDepth`, `postFit`, `postCollar`, `postLift`, `socketWall`,
   *   `socketFloor`, with `removableArmrests`: a post, how deep it stands in its socket,
   *   the room round it there, its collar's height, how far over the socket it is lifted,
   *   and the socket's wall and floor.
   */
  export type Dimension =
    | "seatWidth"
    | "seatDepth"
    | "seatHeight"
    | "backHeight"
    | "backAngle"
    | "armHeight"
    | "footDrop"
    | "wheelDiameter"
    | "casterDiameter"
    | "length"
    | "width"
    | "height"
    | "mass"
    | "seatTilt"
    | "seatThickness"
    | "backThickness"
    | "plateDepth"
    | "plateThickness"
    | "frameTube"
    | "frameWall"
    | "hangerTube"
    | "gripDiameter"
    | "gripLength"
    | "armThickness"
    | "tyreWidth"
    | "tyreDepth"
    | "wheelRim"
    | "hubDiameter"
    | "hubLength"
    | "axleDiameter"
    | "spokeDiameter"
    | "casterWidth"
    | "casterTrail"
    | "casterRise"
    | "casterLeg"
    | "casterSetback"
    | "armRear"
    | "armFront"
    | "rimDiameter"
    | "rimTube"
    | "rimGap"
    | "rimStay"
    | "lockReach"
    | "lockThrow"
    | "lockShoe"
    | "lockRise"
    | "lockGrip"
    | "lockGripLength"
    | "lockBracket"
    | "lockLever"
    | "postDiameter"
    | "postDepth"
    | "postFit"
    | "postCollar"
    | "postLift"
    | "socketWall"
    | "socketFloor";

  /**
   * What an author may color: the upholstery's `cloth`, the `frame` with its forks and
   * sockets, the wheels' and handrims' `alloy`, the bright `lever` of a lock with an
   * armrest's posts, the `axle`, the `rubber` of tyres, grips and pads, and the footplates'
   * `plastic`.
   */
  export type Colored = "cloth" | "frame" | "alloy" | "lever" | "axle" | "rubber" | "plastic";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    WHEELCHAIR_RECIPE_UNITS;

  /**
   * The parameters: the kind, its read model, and any free dimension fixed to a
   * value inside its model's range.
   */
  export type IParams = ISelfPropelledParams | ITransportParams;

  /** A self-propelled chair with one of its read models. */
  export interface ISelfPropelledParams extends ISharedParams {
    /** Which kind. */
    kind: "selfPropelled";

    /**
     * Which read model of the kind (`MODELS`); drawn from the seed when absent.
     * `specimen` is a chair of the author's own sizes, of which the first
     * thirteen dimensions are then required.
     */
    model?: IKindModels["selfPropelled"] | "specimen";
  }

  /** A transport chair with one of its read models. */
  export interface ITransportParams extends ISharedParams {
    /** Which kind. */
    kind: "transport";

    /**
     * Which read model of the kind (`MODELS`); drawn from the seed when absent.
     * `specimen` is a chair of the author's own sizes, of which the first
     * thirteen dimensions are then required.
     */
    model?: IKindModels["transport"] | "specimen";
  }

  /**
   * The read model names each kind offers: every series, seat width in
   * millimetres and caster in inches that the maker's sheet (Karma Medical
   * 2025 manual wheelchair specification) lists for it.
   */
  export interface IKindModels {
    /** The self-propelled series, seat widths and casters the sheet lists. */
    selfPropelled: WheelchairSheetModel<
      (typeof WHEELCHAIR_SHEET_ROWS.selfPropelled)[number]
    >;

    /** The transport series, seat widths and casters the sheet lists. */
    transport: WheelchairSheetModel<
      (typeof WHEELCHAIR_SHEET_ROWS.transport)[number]
    >;
  }

  /**
   * A read model's name: its series, seat width in millimetres and, on 14-inch
   * wheels, its caster in inches, such as `ergo3-460-7`.
   */
  export type Model = IKindModels[Kind];

  /**
   * Each kind's read models whole, from the rows read off the maker's sheet:
   * every figure a row gives for one seat width (seat, back, armrest, caster,
   * overall size and mass) plus the kind's drive wheel, 24 inches
   * self-propelled and 14 transport. Millimetre and inch figures are converted
   * to metres; the back's angle stays in degrees and the mass in kilograms. The table is generated
   * from the sheet, so its keys are the names `IKindModels` lists.
   */
  export const MODELS: Readonly<
    Record<
      Kind,
      Readonly<Record<string, Readonly<Partial<Record<Dimension, number>>>>>
    >
  > = WHEELCHAIR_RECIPE_MODELS;

  /**
   * The ranges each read model states, under the names of `MODELS`.
   *
   * Each has the footrest's reach, and the overall length where the sheet gives
   * two.
   */
  export const RANGES: Readonly<
    Record<
      Kind,
      Readonly<Record<string, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>>
    >
  > = WHEELCHAIR_RECIPE_RANGES;

  /**
   * The parameters both kinds of chair share: the id and an override for any of
   * the chair's dimensions, in that dimension's unit. An override out of its
   * band is reported, and each dimension left out comes from the chosen model or
   * is drawn from the seed.
   */
  interface ISharedParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    readonly location?: IAutoMovieCompilerLocation;
    /** The model's id, unique in a scene; `wheelchair` when absent. */
    id?: string;

    /**
     * How many spokes each rear wheel has.
     *
     * @type uint32
     * @minimum 3
     * @default 24
     */
    wheelSpokes?: number;

    /**
     * Whether each rear wheel has a handrim. Absent: a self-propelled chair has them and a
     * transport chair has none.
     */
    handrims?: boolean;

    /**
     * How many stays hold a handrim to its wheel.
     *
     * @type uint32
     * @minimum 1
     * @default 6
     */
    rimStays?: number;

    /** Colors in place of the authored ones. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Adds a wheel-lock lever ahead of each rear wheel. Absent: none. */
    wheelLocks?: boolean;

    /** Lets each footplate and its hanger swing out. Absent: they are fixed. */
    swingAwayFootplates?: boolean;

    /** Stands each armrest on posts that lift off. Absent: they are fixed. */
    removableArmrests?: boolean;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Parameters of a wheelchair's part: its kind, model, fittings, colors and stated sizes. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    readonly kind?: Kind;
    readonly model?: Model | "specimen";
    readonly handrims?: boolean;
    readonly wheelLocks?: boolean;
    readonly swingAwayFootplates?: boolean;
    readonly removableArmrests?: boolean;
    readonly wheelSpokes?: number;
    readonly rimStays?: number;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a wheelchair as a part standing at `Y = 0` under its rear axle, facing `+Z`.
   *
   * Rear wheels roll on `leftSpin` and `rightSpin`, front casters trail on `leftCasterSwivel`,
   * `leftCasterSpin`, `rightCasterSwivel` and `rightCasterSpin`, optional wheel locks brake their
   * rear wheels without losing either spin coordinate, optional swing-away footplates hinge out on
   * `footplateHingeLeft` and `footplateHingeRight`, and optional removable armrests slide out on
   * `leftArmRelease` and `rightArmRelease`.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareWheelchairPart(params);
  }
}
