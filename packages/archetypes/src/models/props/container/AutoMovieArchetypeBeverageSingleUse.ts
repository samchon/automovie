import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { BEVERAGE_CAN_COLORS } from "../../../internal/beverage-single-use/BEVERAGE_CAN_COLORS";
import { BEVERAGE_SINGLE_USE_BUILD } from "../../../internal/beverage-single-use/BEVERAGE_SINGLE_USE_BUILD";
import { BEVERAGE_SINGLE_USE_REFERENCE } from "../../../internal/beverage-single-use/BEVERAGE_SINGLE_USE_REFERENCE";
import { BEVERAGE_SINGLE_USE_UNITS } from "../../../internal/beverage-single-use/BEVERAGE_SINGLE_USE_UNITS";
import { TAKEAWAY_CUP_COLORS } from "../../../internal/beverage-single-use/TAKEAWAY_CUP_COLORS";
import { createBeverageCan } from "../../../internal/beverage-single-use/createBeverageCan";
import { createTakeawayCup } from "../../../internal/beverage-single-use/createTakeawayCup";
import { createTakeawayLid } from "../../../internal/beverage-single-use/createTakeawayLid";
import { declareBeverageSingleUsePart } from "../../../internal/container-parts/declareBeverageSingleUsePart";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { PROP_DETAILS } from "../../../internal/prop-detail/PROP_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypePourVessel } from "./AutoMovieArchetypePourVessel";

/** Declares a takeaway cup, its lid and a drink can with a pull tab. */
export namespace AutoMovieArchetypeBeverageSingleUse {
  /**
   * Declare a disposable drink container standing on its base at Y zero.
   *
   * The `takeawayCup` kind is a hollow tapered paper cup with a heat sleeve and
   * a lid whose raised spout stands toward `+Z`; `straw` adds a straw through
   * the lid. With `lid: false` it stands open to be filled, and `takeawayLid` is
   * the lid by itself, which a hand puts on: its skirt then reaches down over the
   * cup's rim by the skirt's share of `lidHeight`. The `beverageCan` kind is a hollow, sealed can. Its opening lies
   * toward `+Z` and the finger end of its pull tab toward `-Z`; lifting the tab
   * folds the opening's flap down into the can.
   *
   * @param params The required kind, source location, optional scene ID and
   *   that kind's authored dimensions.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypeBeverageSingleUse.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBeverageSingleUse.Affordance,
    AutoMovieArchetypeBeverageSingleUse.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel<Affordance, Dimension>(
      own.kind === "takeawayCup"
        ? createTakeawayCup(own, seed)
        : own.kind === "takeawayLid"
          ? createTakeawayLid(own, seed)
          : createBeverageCan(own, seed),
      detail,
      PROP_DETAILS.beverage,
    );
  }

  /**
   * The kinds:
   *
   * - `takeawayCup`: a paper coffee cup with a heat sleeve, lidded or open.
   * - `takeawayLid`: the lid of such a cup by itself.
   * - `beverageCan`: an aluminium drink can.
   */
  export type Kind = "takeawayCup" | "takeawayLid" | "beverageCan";

  /**
   * Places and controls:
   *
   * - `body`: the grip round the sleeve, the can or the lid's skirt.
   * - `lip`: where the mouth drinks, facing up: the lid's spout, an open cup's
   *   rim or the can's rim beside its opening.
   * - `lidEdge`: the top of the lid or the can's rim, facing up.
   * - `mouth`: an open cup's mouth, level with its rim, where a drink is poured
   *   in and the lid goes on.
   * - `strawTip`: a cup's straw end, present with a straw.
   * - `pullTab`: a can's tab, a hinge that lifts its finger end.
   * - `tabEdge`: the finger end of the tab, facing out along it.
   * - `mouthFlap`: the flap of the can's opening, which follows the tab.
   */
  export type Affordance =
    | "body"
    | "lip"
    | "lidEdge"
    | "mouth"
    | "strawTip"
    | "pullTab"
    | "tabEdge"
    | "mouthFlap";

  /** The cup's measurements, metres except `mass` in kilograms. */
  export type CupDimension =
    | "rimDiameter"
    | "upperDiameter"
    | "lowerDiameter"
    | "baseDiameter"
    | "height"
    | "wallThickness"
    | "sleeveBase"
    | "sleeveHeight"
    | "sleeveThickness"
    | "lidHeight"
    | "sipDiameter"
    | "mass";

  /** The lid's measurements, metres except `mass` in kilograms. */
  export type LidDimension =
    | "rimDiameter"
    | "wallThickness"
    | "lidHeight"
    | "sipDiameter"
    | "mass";

  /** The can's measurements, metres except `mass` in kilograms. */
  export type CanDimension =
    | "diameter"
    | "neckDiameter"
    | "height"
    | "shoulderHeight"
    | "recessDepth"
    | "wallThickness"
    | "tabLength"
    | "tabWidth"
    | "tabThickness"
    | "mass";

  /**
   * Every measurement of either kind:
   *
   * - `rimDiameter`, `baseDiameter`: the cup's outer diameters at rim and base.
   * - `lowerDiameter`, `upperDiameter`: the cup's outer diameters at the foot
   *   and top of the sleeve.
   * - `height`: the cup's rim above its base, or the can's rim above its base.
   * - `wallThickness`: the wall's thickness.
   * - `sleeveBase`, `sleeveHeight`, `sleeveThickness`: the sleeve.
   * - `lidHeight`, `sipDiameter`: the lid and its sip hole.
   * - `strawLength`, `strawDiameter`, `strawWall`: the optional straw.
   * - `diameter`, `neckDiameter`: the can's body and its narrowed ends.
   * - `shoulderHeight`: the height of each taper of the can.
   * - `recessDepth`: the lid below the can's rim.
   * - `tabLength`, `tabWidth`, `tabThickness`: the pull tab.
   * - `mass`: the empty container.
   */
  export type Dimension =
    | CupDimension
    | CanDimension
    | "strawLength"
    | "strawDiameter"
    | "strawWall";

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BEVERAGE_SINGLE_USE_UNITS;

  /** No kind has a measured range; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { takeawayCup: {}, takeawayLid: {}, beverageCan: {} };

  /** What a cup's lid is made to, as shares of its height. */
  export interface ILidBuild {
    /** How far its skirt reaches down over the rim. */
    skirt: number;

    /** How far its spout stands up from its plate. */
    spout: number;

    /** The spout's middle in from the plate's edge, in sip holes. */
    spoutInset: number;

    /** Radius of the spout at its foot, in sip holes. */
    spoutRoot: number;

    /** Radius of the spout at its top, in sip holes. */
    spoutTop: number;

    /** Diameter of the hole for a straw, of the straw's. */
    strawHole: number;
  }

  /** What a can's end is made to. */
  export interface ICanBuild {
    /** The opening in the end. */
    mouth: ICanMouth;

    /** The rivet that holds the tab. */
    rivet: IRivet;

    /** Thickness of the opening's flap, of the end's. */
    sheet: number;

    /** Radius of the tab's finger hole, of the tab's width. */
    finger: number;

    /** Degrees the tab lifts. */
    lift: number;

    /** Degrees the flap has folded down when the tab is lifted whole. */
    fold: number;
  }

  /** A can's opening, in radii of the end. */
  export interface ICanMouth {
    /** Its centre, from the rivet. */
    centre: number;

    /** Half its size across. */
    across: number;

    /** Half its size along. */
    along: number;

    /** The flap's size, of the opening's, so that a scored line shows round it. */
    flap: number;
  }

  /** The rivet of a can, in widths of the tab unless stated. */
  export interface IRivet {
    /** Its radius. */
    radius: number;

    /** Its height, of the tab's thickness. */
    height: number;

    /** Radius of the plate it holds on the end. */
    plate: number;

    /** That plate's thickness, of the tab's. */
    thickness: number;

    /** Radius of the hole round it in the tab. */
    hole: number;
  }

  /** What each is made to where the author states nothing. */
  export interface IBuilds {
    /** A cup's lid. */
    lid: ILidBuild;

    /** A can. */
    can: ICanBuild;
  }

  /** The build of a lid and of a can where the author states none. */
  export const BUILD: Readonly<IBuilds> = BEVERAGE_SINGLE_USE_BUILD;

  /**
   * What of a can has a color of its own:
   *
   * - `body`: the wall and the floor.
   * - `end`: the end and the rivet.
   * - `flap`: the flap in its opening.
   * - `tab`: the tab.
   */
  export type CanColored = "body" | "end" | "flap" | "tab";

  /** The colors where the author states none; all of them are authored. */
  export const CAN_COLORS: Readonly<Record<CanColored, string>> =
    BEVERAGE_CAN_COLORS;

  /** One layout of each kind; its sizes are estimates. */
  export interface IReference {
    /** One layout of the cup. */
    readonly takeawayCup: Readonly<Record<CupDimension, number>>;

    /** One layout of the cup's lid by itself. */
    readonly takeawayLid: Readonly<Record<LidDimension, number>>;

    /** One layout of the can. */
    readonly beverageCan: Readonly<Record<CanDimension, number>>;
  }

  /**
   * One layout for each kind, for display and for callers without a measured
   * specimen. Its sizes are estimates. Pass it, or your own, to {@link create}.
   */
  export const REFERENCE: IReference = BEVERAGE_SINGLE_USE_REFERENCE;

  /** The straw of a cup, on its floor and through the middle of its lid. */
  export interface IStraw {
    /** Whole length, metres. */
    length: number;

    /** Outer diameter, metres. */
    diameter: number;

    /** Thickness of its wall, metres; 0.075 of the diameter when left out. */
    wall?: number;
  }

  /** The cup's, its lid's or the can's parameters. */
  export type IParams = (ICupParams | IOpenCupParams | ILidParams | ICanParams) &
    AutoMovieArchetypeDetail.IOptions;

  /** What of a cup has a colour of its own. */
  export type Colored = keyof typeof TAKEAWAY_CUP_COLORS;

  /** A cup's authored colours. */
  export const COLORS: Readonly<Record<Colored, string>> = TAKEAWAY_CUP_COLORS;

  /** The parameters of a takeaway cup under its lid. */
  export interface ICupParams extends Record<CupDimension, number> {
    /** The cup wears its lid. */
    lid?: true;

    /** What the lid is made to, over {@link BUILD}. */
    build?: Partial<ILidBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Selects the takeaway cup. */
    kind: "takeawayCup";

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `takeawayCup`. */
    id?: string;

    /** Adds a straw through the lid. Absent, the cup has none. */
    straw?: IStraw;
  }

  /** The parameters of a takeaway cup without a lid. */
  export interface IOpenCupParams extends Record<
    Exclude<CupDimension, "lidHeight" | "sipDiameter">,
    number
  > {
    /** The cup stands open. */
    lid: false;

    /** An open cup has no lid to build. */
    build?: undefined;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Selects the takeaway cup. */
    kind: "takeawayCup";

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `takeawayCup`. */
    id?: string;

    /** Stands a straw in the cup. Absent, the cup has none. */
    straw?: IStraw;
  }

  /** The parameters of a takeaway cup's lid by itself. */
  export interface ILidParams extends Record<LidDimension, number> {
    /** Selects the lid. */
    kind: "takeawayLid";

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `takeawayLid`. */
    id?: string;

    /** The straw its middle hole lets through. Absent, it has no such hole. */
    strawDiameter?: number;

    /** What the lid is made to, over {@link BUILD}. */
    build?: Partial<ILidBuild>;

    /** Color of the lid, as `#rrggbb`; the `lid` of {@link COLORS} when absent. */
    color?: string;
  }

  /** What runs out of a can over its rim, by the channel `pouring`, 0 at rest. */
  export interface IStream extends AutoMovieArchetypePourVessel.IStream {
    /** Its color, as `#rrggbb`. */
    color: string;
  }

  /** The beverage can's parameters. */
  export interface ICanParams extends Record<CanDimension, number> {
    /** What the can's end is made to, over {@link BUILD}. */
    build?: Partial<ICanBuild>;

    /** What differs from {@link CAN_COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<CanColored, string>>>;

    /** The drink that runs out beside the opening. Absent, nothing pours. */
    stream?: IStream;

    /** Selects the beverage can. */
    kind: "beverageCan";

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `beverageCan`. */
    id?: string;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      takeawayCup: true,
      takeawayLid: true,
      beverageCan: true,
    }),
  } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /**
   * Kind, sizes, lid and mass of a container. Of the sizes, each kind reads its own in
   * {@link IReference}, which also gives those its author leaves out.
   */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<CupDimension | LidDimension | CanDimension, "mass">, PartMeasure>>
    > {
    /** The kind; a can when absent. */
    readonly kind?: Kind;

    /**
     * What a cup wears: its own lid when absent or `true`, none where `false`, or another part
     * whose port `base` comes to the middle of the rim and which has the sites `lip` and
     * `lidEdge`.
     */
    readonly lid?: boolean | IAutoMoviePart | IAutoMoviePartUse;

    /** Stands a straw in a cup. Absent, it has none. */
    readonly straw?: Readonly<IStraw>;

    /**
     * Mass of the empty container, kilograms. Absent, the reference one has its own mass and
     * any other one weighs by its walls.
     */
    readonly kg?: number;
  }

  /**
   * Declare an empty container standing on the origin.
   *
   * - A cup has `rest`, `inside`, `mouth`, `edge`, `leftGrip`, `rightGrip`, `body` and `lip`,
   *   with a lid `lidEdge` and with a straw `strawTip`.
   * - A lid alone has `body`, `lip` and `lidEdge`, its seat on the origin.
   * - A can has `rest`, `body`, `mouth`, `lip`, `lidEdge` and `tabEdge`, and the controls
   *   `pullTab` and `mouthFlap`. The flap stays open when the tab comes back, so the two move
   *   by themselves.
   *
   * @param params What differs from the reference container.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBeverageSingleUsePart(params);
  }
}
