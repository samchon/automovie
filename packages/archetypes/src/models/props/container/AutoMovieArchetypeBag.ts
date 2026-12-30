import type {
  AutoMovieAcousticMaterial,
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelLine,
  IAutoMovieModelValue,
  IAutoMovieModelYieldSheet,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { BAG_BUILDS } from "../../../internal/container-geometry/BAG_BUILDS";
import { BAG_COLORS } from "../../../internal/container-geometry/BAG_COLORS";
import { BAG_FORMS } from "../../../internal/container-geometry/BAG_FORMS";
import { BAG_GROSS_LIMITS } from "../../../internal/container-geometry/BAG_GROSS_LIMITS";
import { BAG_HANDLE } from "../../../internal/container-geometry/BAG_HANDLE";
import { BAG_MODELS } from "../../../internal/container-geometry/BAG_MODELS";
import { BAG_PULLS } from "../../../internal/container-geometry/BAG_PULLS";
import { BAG_UNITS } from "../../../internal/container-geometry/BAG_UNITS";
import { createBagArchetype } from "../../../internal/container-geometry/createBagArchetype";
import { declareBagPart } from "../../../internal/container-parts/declareBagPart";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { BAG_BANDS } from "../../../internal/handheld-accessories/BAG_BANDS";
import type { IObjectPart } from "../../../internal/object-parts/IObjectPart";
import { PROP_DETAILS } from "../../../internal/prop-detail/PROP_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** A bag, case or toolbox carried by hand, on a shoulder or on the back. */
export namespace AutoMovieArchetypeBag {
  /**
   * A carried bag: a tote open at the top with handles and a shoulder strap,
   * its hollow reached through its `mouth` and its floor the `inside`
   * surface, a backpack, a cabin suitcase with a telescopic handle, a
   * briefcase, a toolbox, a handbag or a duffel.
   *
   * The bag stands on its base at the origin, its wide face toward `+Z`; a
   * suitcase's, a briefcase's, a toolbox's and a duffel's top handle is as long
   * and as clear of the top as the author gives, and without that as `HANDLE`;
   * a handbag's stands its drop above the top. Every bag is hollow. A backpack,
   * a suitcase and a briefcase open at the front by a `lid` hinged on their
   * right edge, a toolbox, a handbag and a duffel at the top by one hinged at
   * the back that carries the handle. What a bag holds is a mass inside it. A backpack's straps are on its `-Z` face, against
   * the back of a wearer who faces `-Z`. A suitcase's pull handle is a part on
   * the `telescope` slider, so drawing it out raises it to the height it is
   * pulled at.
   *
   * @example
   *   // A satchel, by its parts: a front flap, a carry handle and a shoulder strap.
   *   const satchel = AutoMovieArchetypeBag.create({
   *     location,
   *     form: { ...AutoMovieArchetypeBag.FORMS.briefcase, name: "satchel", shoulderStrap: true },
   *     build: AutoMovieArchetypeBag.BUILDS.briefcase,
   *     width: 0.38, height: 0.28, depth: 0.1, strapDrop: 0.5,
   *     handleDiameter: 0.02, handleClearance: 0.05, mass: 1.1,
   *   });
   *
   * @param params The kind or the parts, the load and any dimension the author
   *   fixes.
   * @param seed The seed that picks the model when none is given and draws
   *   every dimension left free inside its band. Without a seed, a model or
   *   dimension left free is reported.
   * @returns The admitted model or findings about the authored inputs.
   */
  export function create(
    params: AutoMovieArchetypeBag.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeBag.Affordance,
    AutoMovieArchetypeBag.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(
      createBagArchetype(own, seed),
      detail,
      PROP_DETAILS.suitcase,
    );
  }

  /** Estimated thickness of an open tote's wall and bottom, metres. */
  export const WALL: number = BAG_BUILDS.tote.wall;

  /**
   * How a bag is made, lengths in metres and the rest in shares. Every kind reads
   * `wall`; the other fields name the kinds that read them.
   */
  export interface IBuild {
    /** Thickness of the walls. */
    wall: number;

    /** The share of a closed bag's depth that lies behind its seam and zip. */
    seam: number;

    /** How far a closed bag's lid turns, degrees. A tote has no lid. */
    opening: number;

    /** A suitcase's telescopic handle. */
    pull: IPull;

    /** A backpack's shoulder straps. */
    straps: IStraps;

    /** Lengths of a handle without a `handleLength` and of a shoulder strap, of the width. */
    loops: ILoops;

    /** The zip of a closed bag, and the thickness of a tote's. */
    zip: IZipBuild;

    /** A tote's zipped pocket. */
    pocket: IPocket;

    /** The forks of a suitcase's wheels. */
    fork: IFork;
  }

  /** A retracted telescopic handle. */
  export interface IPull {
    /** Height of the bar above the top. */
    rise: number;

    /** Distance of the bar and its posts from the back. */
    inset: number;

    /** Length of the bar, of the case's width. */
    reach: number;

    /** Radius of each post. */
    post: number;
  }

  /** Where shoulder straps run on the back panel. */
  export interface IStraps {
    /** Distance between the two, of the width. */
    apart: number;

    /** Height of the lower end, of the height. */
    low: number;

    /** Height of the upper end, of the height. */
    high: number;
  }

  /** The loops a bag hangs by. */
  export interface ILoops {
    handle: number;
    strap: number;

    /**
     * Radius of what holds a second handle or a worn strap off the bag, of the
     * handle's or the strap's own.
     */
    post: number;
  }

  /** A zip. */
  export interface IZipBuild {
    /** Radius of its track and of its pull. */
    radius: number;

    /** Length of a closed bag's track, of the width. */
    reach: number;
  }

  /** A pocket on a tote's front wall. */
  export interface IPocket {
    /** Its width, of the tote's. */
    width: number;

    /** Its height, of the tote's. */
    height: number;

    /** Height of its upper edge, of the tote's. */
    top: number;
  }

  /**
   * A wheel's fork. `gap` and `arm` are shares of the wheel's width, the rest of
   * its radius.
   */
  export interface IFork {
    /** From the wheel's middle to an arm. */
    gap: number;

    /** Thickness of an arm. */
    arm: number;

    /** The wheel's middle behind the case's back. */
    stand: number;

    /** Height of an arm, and its length behind the back. */
    height: number;
    length: number;

    /** Radius of the pin, and of the wheel's bore round it. */
    pin: number;
    bore: number;

    /** How much of the wheel's width its tread rounds at either side. */
    chamfer: number;

    /** The wheel's radius at its two sides, of its greatest. */
    shoulder: number;
  }

  /** The parts of each named kind, to state another bag from. */
  export const FORMS: Readonly<Record<Kind, IForm>> = BAG_FORMS;

  /**
   * The parts a bag has. Its sizes, limits, handles and joints follow from them,
   * whether or not the bag has a name among the kinds.
   */
  export type IForm = IOpenForm | ITopForm | IFrontForm;

  /** A bag open at its top, four walls on a bottom. */
  export interface IOpenForm extends IFormParts {
    /** No lid. */
    opening: "open";

    /** Never: the posts of a pull bar slide inside a closed case. */
    telescope: false;
  }

  /** A bag whose top turns up. */
  export interface ITopForm extends IFormParts {
    /** A lid between the walls, hinged along the back, with the handle on it. */
    opening: "top";

    /** Never: the lid lies where the posts of a pull bar would slide. */
    telescope: false;
  }

  /** A bag that opens like a book. */
  export interface IFrontForm extends IFormParts {
    /** A tray before the seam, hinged along the right edge. */
    opening: "front";

    /** Whether a pull bar slides up out of the back on two posts. */
    telescope: boolean;
  }

  interface IFormParts {
    /** What the bag is called. */
    name: string;

    /** What it sounds like when it is set down. */
    acoustic: AutoMovieAcousticMaterial;

    /**
     * Which size says how high the handle stands: `handleClearance`, the room
     * under it, or `handleDrop`, its top above the body.
     */
    handle: "clearance" | "drop";

    /** Whether a longer loop over the top hangs on a shoulder. */
    shoulderStrap: boolean;

    /** Whether two straps run up the back for a wearer. */
    backStraps: boolean;
  }

  /** The build of a bag whose author states none; all of it is an estimate. */
  export const BUILDS: Readonly<Record<Kind, IBuild>> = BAG_BUILDS;

  /**
   * What has a color of its own:
   *
   * - `cover`: the body and the lid.
   * - `webbing`: the handles and straps.
   * - `trim`: a pull bar, the tires and a zip's track.
   * - `metal`: the pull bar's posts, a wheel's pin and a zip's pull.
   * - `forks`: the arms that hold the wheels.
   * - `pocket`: a tote's pocket.
   */
  export type Colored = "cover" | "webbing" | "trim" | "metal" | "forks" | "pocket";

  /** The colors of each kind where the author states none; a bag without a kind has a tote's. */
  export const COLORS: Readonly<Record<Kind, Readonly<Record<Colored, string>>>> = BAG_COLORS;

  /**
   * The kinds of bag:
   *
   * - `tote`: an open-topped tote with a shoulder strap.
   * - `backpack`: a backpack with two shoulder straps.
   * - `suitcase`: a suitcase with a top handle and a telescopic handle.
   * - `briefcase`: a briefcase with a top handle.
   * - `toolbox`: a toolbox with a top handle.
   * - `handbag`: a handbag with a top handle.
   * - `duffel`: a duffel bag with a top handle.
   */
  export type Kind =
    | "tote"
    | "backpack"
    | "suitcase"
    | "briefcase"
    | "toolbox"
    | "handbag"
    | "duffel";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    tote: true,
    backpack: true,
    suitcase: true,
    briefcase: true,
    toolbox: true,
    handbag: true,
    duffel: true,
  });

  /**
   * The Revised NIOSH Lifting Equation's optimal handle's length and clearance,
   * metres (Applications Manual, NIOSH 94-110, Table 6 note 1, p. 30,
   * https://stacks.cdc.gov/view/cdc/209665/cdc_209665_DS1.pdf): at least 11.5 cm
   * long, 5 cm clear of the top. A suitcase, a briefcase, a toolbox, a duffel
   * and a handbag have it unless `handleLength` and `handleClearance` say
   * otherwise.
   */
  export const HANDLE: Readonly<IHandle> = BAG_HANDLE;

  /** Published limits on a bag and its contents together, for `grossLimit`. */
  export const GROSS_LIMITS: Readonly<{ iataPiece: number }> = BAG_GROSS_LIMITS;

  /**
   * The affordance ids:
   *
   * - `grip`: the carrying handle above the top, gripped from above; every
   *   kind.
   * - `strapGrip`: the top of a tote's shoulder strap, hooked over the shoulder or
   *   the fingers.
   * - `leftHandleFoot`, `rightHandleFoot`, `leftStrapFoot`, `rightStrapFoot`: the two
   *   feet of the handle and of that strap.
   * - `leftStrapLow`, `leftStrapHigh`, `rightStrapLow`, `rightStrapHigh`: the ends of a
   *   backpack's shoulder straps.
   * - `leftStrapGrip`, `rightStrapGrip`: a backpack's shoulder straps, each frame at the
   *   strap's middle with the strap's length along it so a site names its top,
   *   on the left (`-X`) and the right of a wearer who faces `-Z` with the bag
   *   on the back.
   * - `telescope`: a suitcase's telescopic handle, a slider travelling up.
   * - `pullGrip`: the bar of that handle, which rides the telescope.
   * - `mouth`: a tote's open top at the rim's centre, an aperture whose `+Y`
   *   points down into the bag, the inside width along `X` by the inside depth
   *   across, through which a hand reaches in.
   * - `inside`: a tote's floor inside, on top of its bottom, an unrotated surface
   *   frame with `+Y` up, the inside width by the inside depth, where things
   *   put in the bag rest. In a closed bag it is the cavity that the lid shuts,
   *   on the same floor.
   * - `lid`: a closed bag's lid, a hinge shut at zero.
   * - `lidEdge`: the free edge of a front lid, pinched to open it. A top lid is
   *   raised by the `grip` that stands on it.
   * - `supportGrip`: with a suitcase's `hoist`, a second bar on the left (`+X`)
   *   face.
   * - `leftWheel`, `rightWheel`: with `wheels`, each back wheel's spin.
   * - `zipSlide`, `zipTrack`, `zipPull`: with `zip`, the pull's slider along
   *   `+X`, the track it runs on and the pinched pull tab, across the top of a
   *   closed bag or over the front pocket of a tote.
   * - `wear`, `leftShoulderLoop`, `rightShoulderLoop`: with a backpack's
   *   `wear`, its back panel and the loop at the top of each strap.
   * - `leftStrapMouth`, `rightStrapMouth`: with `wear`, the opening between
   *   each strap and the back panel, an aperture whose `+Y` points toward the
   *   strap along `-Z` and whose `+Z` points sideways away from the bag's
   *   middle, the way an arm goes through; its width runs along the strap and
   *   its height is `strapClearance`.
   */
  export type Affordance =
    | "grip"
    | "strapGrip"
    | `${"left" | "right"}${"Handle" | "Strap"}Foot`
    | `${"left" | "right"}Strap${"Low" | "High" | "Grip"}`
    | "telescope"
    | "pullGrip"
    | "mouth"
    | "inside"
    | "lid"
    | "lidEdge"
    | "supportGrip"
    | "leftWheel"
    | "rightWheel"
    | "zipSlide"
    | "zipTrack"
    | "zipPull"
    | "wear"
    | "leftShoulderLoop"
    | "rightShoulderLoop"
    | "leftStrapMouth"
    | "rightStrapMouth";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `width`, `height`, `depth`: the body along `+X`, `+Y` and `+Z`.
   * - `handleDrop`: the top of a tote's or a handbag's handles above its body.
   * - `strapDrop`: the top of a tote's shoulder strap above its body.
   * - `strapClearance`: the gap a worn backpack's straps leave before its back
   *   panel, given in `wear`.
   * - `pullHeight`: a suitcase's pull bar above the floor when drawn out.
   * - `handleDiameter`: a suitcase's, a briefcase's, a toolbox's, a duffel's or a
   *   handbag's handle bar, or a tote's or a backpack's handle and strap
   *   webbing.
   * - `handleLength`: the carry handle's length between its two feet; a tote's is
   *   the share `loops.handle` of its width until stated.
   * - `handleClearance`: the space under that handle; every kind but a tote and a
   *   handbag, whose `handleDrop` gives it.
   * - `mass`: the empty bag, kilograms.
   * - `load`: what the bag holds, kilograms, filling a closed bag and lying on a
   *   tote's bottom.
   * - `grossLimit`: the most the bag and its contents may weigh together,
   *   kilograms.
   * - `wheelDiameter`, `wheelWidth`: a suitcase's wheels, given in `wheels`.
   * - `zipPullLength`: a zip pull tab's length, given in `zip`.
   */
  export type Dimension =
    | "width"
    | "height"
    | "depth"
    | "handleDrop"
    | "strapDrop"
    | "strapClearance"
    | "pullHeight"
    | "handleDiameter"
    | "handleLength"
    | "handleClearance"
    | "mass"
    | "load"
    | "grossLimit"
    | "wheelDiameter"
    | "wheelWidth"
    | "zipPullLength";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    BAG_UNITS;

  /**
   * The parameters: the kind, the load, and any free dimension fixed to a value
   * inside its band.
   */
  export type IParams =
    | ISuitcaseParams
    | IBackpackParams
    | IToteParams
    | IOtherBagParams
    | IFormedOpenParams
    | IFormedClosedParams;

  /** A suitcase, with its cabin-limit model and pull height. */
  export interface ISuitcaseParams extends ISharedParams {
    /** Selects the suitcase. */
    kind: "suitcase";

    /** Never present: the kind states the parts. */
    form?: never;

    /**
     * Whose sizes these are. `published` takes the cited ones. A `specimen`
     * states its own width, height and depth. A bag without cited sizes always
     * states its own.
     *
     * @default "published"
     */
    sizes?: "published" | "specimen";

    /** Adds a second hoisting bar on the left face. */
    hoist?: boolean;

    /** Adds two wheels behind the back face, each in its own fork. */
    wheels?: IWheels;

    /** Adds a zip track across the top with a sliding pull. */
    zip?: IZip;
  }

  /** A backpack, with its worn places. */
  export interface IBackpackParams extends ISharedParams {
    /** Selects the backpack. */
    kind: "backpack";

    /** Never present: the kind states the parts. */
    form?: never;

    /** Never present: a backpack always states its own sizes. */
    sizes?: never;

    /**
     * Stands the shoulder straps off the back panel and adds the places a
     * wearer takes. Without it the straps lie flat on the panel.
     */
    wear?: IWear;

    /** Adds a zip track across the top with a sliding pull. */
    zip?: IZip;

    /** Never present: only a suitcase has a cabin-limit model. */
    model?: never;

    /** Never present: only a suitcase has a pull height. */
    pull?: never;
  }

  /** A tote, open at the top, whose zip closes a pocket on its front. */
  export interface IToteParams extends ISharedParams {
    /** Selects the tote. */
    kind: "tote";

    /** Never present: the kind states the parts. */
    form?: never;

    /** Never present: a tote always states its own sizes. */
    sizes?: never;

    /** Adds a pocket on the front wall, its zip along the upper edge. */
    zip?: IZip;

    /**
     * What was measured of the walls' cloth, its warp running upward. Without it
     * the walls are rigid. With it they are limp, held by the handle and strap
     * above, where these are sewn on, and the rigid bottom below; the pocket stays rigid.
     */
    sheet?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /** Never present: only a suitcase has a cabin-limit model. */
    model?: never;

    /** Never present: only a suitcase has a pull height. */
    pull?: never;
  }

  /** A briefcase, toolbox, handbag or duffel, without model or pull height. */
  export interface IOtherBagParams extends ISharedParams {
    /** A closed bag other than the suitcase and backpack. */
    kind: Exclude<Kind, "suitcase" | "backpack" | "tote">;

    /** Never present: the kind states the parts. */
    form?: never;

    /**
     * Whose sizes these are. `published` takes the cited ones. A `specimen`
     * states its own width, height and depth. A bag without cited sizes always
     * states its own.
     *
     * @default "published"
     */
    sizes?: "published" | "specimen";

    /** Adds a zip track across the top with a sliding pull. */
    zip?: IZip;

    /** Never present: only a suitcase has a cabin-limit model. */
    model?: never;

    /** Never present: only a suitcase has a pull height. */
    pull?: never;
  }

  /** An open bag by its own parts. */
  export interface IFormedOpenParams extends IFormedParams {
    /** The parts the bag has. */
    form: IOpenForm;

    /** What was measured of the walls' cloth, as {@link IToteParams.sheet}. */
    sheet?: IToteParams["sheet"];
  }

  /** A closed bag by its own parts. */
  export interface IFormedClosedParams extends IFormedParams {
    /** The parts the bag has. */
    form: ITopForm | IFrontForm;
  }

  /** How a worn backpack's straps stand, metres. */
  export interface IWear {
    /** The clear gap between each strap and the back panel, for an arm. */
    strapClearance: number;
  }

  /** A suitcase's wheels, metres. */
  export interface IWheels {
    /** The wheel's diameter. */
    diameter: number;

    /** The wheel's width along its axle. */
    width: number;
  }

  /** A zip's pull tab, metres. */
  export interface IZip {
    /** The pull tab's length. */
    pullLength: number;
  }

  /** A model's read figures, by dimension. */
  export type Figures = Readonly<Partial<Record<Dimension, number>>>;

  /**
   * The suitcases read, each a cabin baggage limit:
   *
   * - `lufthansa`: Lufthansa's, 0.55 by 0.4 by 0.23 m.
   * - `iata`: IATA's guide, 0.56 by 0.45 by 0.25 m.
   */
  export type Model = keyof typeof BAG_MODELS.suitcase;

  /**
   * A bag by its own parts. It has no cited sizes, so its author states each one
   * the parts need, and its build whole, for which one of {@link BUILDS} may
   * stand.
   */
  interface IFormedParams extends ISharedParams {
    /** Never present: the parts are stated instead. */
    kind?: never;

    /** What the bag is made to. */
    build: IBuild;

    /** Adds a second hoisting bar on the left face. */
    hoist?: boolean;

    /** Adds two wheels behind the back face, each in its own fork. */
    wheels?: IWheels;

    /** Stands the back straps off the panel and adds the places a wearer takes. */
    wear?: IWear;

    /** Adds a zip: across the top of a closed bag, on the pocket of an open one. */
    zip?: IZip;

    /** Never present: the author states the sizes. */
    sizes?: never;

    /** Never present: the author states the sizes. */
    model?: never;

    /** Never present: the author states `pullHeight`. */
    pull?: never;
  }

  /**
   * Each kind's models whole: a suitcase's height x width x
   * depth, Lufthansa's carry-on limit 55 x 40 x 23 cm
   * (https://www.lufthansa.com/us/en/carry-on-baggage) and IATA's 56 x 45 x 25
   * cm guide
   * (https://www.iata.org/en/programs/ops-infra/baggage/passenger-baggage-rules/).
   */
  export const MODELS: Readonly<
    Partial<Record<Kind, Readonly<Record<Model, Figures>>>>
  > = BAG_MODELS;

  /** The pull heights read: the two a luggage-pulling study tested. */
  export type Pull = keyof typeof BAG_PULLS.suitcase;

  /**
   * Each kind's pull heights: 100 and 110 cm, tested in
   * Industrial Health 45(6):756-765, 2007
   * (https://www.jstage.jst.go.jp/article/indhealth/45/6/45_6_756/_article).
   */
  export const PULLS: Readonly<
    Partial<Record<Kind, Readonly<Record<Pull, Figures>>>>
  > = BAG_PULLS;

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>>>
  > = BAG_BANDS;

  /** A carry handle's least length and clearance, the shape of `HANDLE`. */
  export interface IHandle {
    /** The handle's least length, metres. */
    length: number;

    /** The handle's least clearance above the top, metres. */
    clearance: number;
  }

  /**
   * The parameters every bag shares: its kind, catalogue choices, id and load,
   * and an override for any of its dimensions, in that dimension's unit. An
   * override out of its band is reported, and each dimension left out comes from
   * the chosen model or is drawn from the seed.
   */
  interface ISharedParams
    extends AutoMovieArchetypeDetail.IOptions, Partial<
      Record<
        Exclude<
          Dimension,
          "strapClearance" | "wheelDiameter" | "wheelWidth" | "zipPullLength"
        >,
        number
      >
    > {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** A suitcase's cabin limit; drawn from the seed when absent. */
    model?: Model;

    /**
     * A suitcase's pull height; drawn from the seed when neither this nor
     * `pullHeight` is given.
     */
    pull?: Pull;

    /** The model's id, unique in a scene; the kind when absent. */
    id?: string;

    /** What the bag is made to, over the kind's {@link BUILDS}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /**
     * What was measured of the whole cross section of its handle's and straps' webbing.
     * Each is then limp between its two feet. Stiff when absent.
     */
    matter?: IAutoMovieModelLine.IMatter;

    /**
     * The mass of what the bag holds, kilograms. Absent, the bag is empty and
     * publishes no load.
     */
    load?: number;

    /**
     * The most the bag and its load may weigh together, kilograms, as an airline
     * or a lifting rule sets it, such as `GROSS_LIMITS.iataPiece`. A heavier
     * packed bag is reported. Absent, nothing limits it.
     */
    grossLimit?: number;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /**
   * Reference specimen measurements for each kind, metres and kilograms, for
   * callers without a measured bag. Pass required dimensions explicitly to
   * `create`; they remain required inputs, not defaults.
   */
  export const REFERENCE: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, number>>>>
  > = {
    tote: {
      width: 0.34,
      height: 0.32,
      depth: 0.16,
      handleDrop: 0.18,
      strapDrop: 0.58,
      handleDiameter: 0.025,
      mass: 0.6,
    },
    backpack: {
      width: 0.3,
      height: 0.42,
      depth: 0.18,
      handleDiameter: 0.025,
      mass: 0.45,
    },
    suitcase: {
      handleDiameter: 0.028,
      mass: 3.6,
    },
    briefcase: {
      width: 0.43,
      height: 0.37,
      depth: 0.11,
      handleDiameter: 0.028,
      mass: 2.6,
    },
    toolbox: {
      handleDiameter: 0.028,
      mass: 1.5,
    },
    handbag: {
      handleDrop: 0.115,
      handleDiameter: 0.024,
      mass: 0.3,
    },
    duffel: {
      width: 0.635,
      height: 0.355,
      depth: 0.355,
      handleDiameter: 0.028,
      mass: 1.62,
    },
  };

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /**
   * Kind, sizes and options of a bag. Its published sizes and {@link REFERENCE} give what its
   * author leaves out, and a handle without sizes is that of {@link HANDLE}.
   */
  export interface IPartParams
    extends Readonly<
      Partial<
        Record<
          | "width"
          | "height"
          | "depth"
          | "handleDiameter"
          | "handleLength"
          | "handleClearance"
          | "handleDrop"
          | "strapDrop"
          | "pullHeight",
          PartMeasure
        >
      >
    > {
    /** The kind; a suitcase when absent. */
    readonly kind?: Kind;

    /** A suitcase's cabin limit; `lufthansa` when absent. */
    readonly model?: Model;

    /** A suitcase's pull height; `pull100` when absent. A stated `pullHeight` wins over it. */
    readonly pull?: Pull;

    /** Adds a second hoisting bar on the left face. */
    readonly hoist?: boolean;

    /** Adds two wheels behind the back face, each in its own fork. */
    readonly wheels?: Readonly<IWheels>;

    /** Stands a backpack's straps off its back and adds the places a wearer takes. */
    readonly wear?: Readonly<IWear>;

    /** Adds a zip, which a tote has on a pocket. */
    readonly zip?: Readonly<IZip>;

    /** Matter of the walls; the common one of the kind when absent. */
    readonly matter?: IObjectPart.Matter;

    /** Measured upright wall cloth, warp along +Y. The floor and horizontal panels stay rigid. */
    readonly sheet?: IToteParams["sheet"];

    /** Measured webbing of the handles and straps. Without it they are stiff. */
    readonly cord?: IAutoMovieModelLine.IMatter;

    /**
     * Another lid. Its port `base` comes to the middle of the hinge line, its axes as those of
     * the shut bag, and it has the site `grip`: the carrying handle of a top lid, and the free
     * edge of a front one.
     */
    readonly lid?: IAutoMoviePart | IAutoMoviePartUse;

    /**
     * Mass of the empty bag, kilograms. Absent, the reference bag of its kind has the mass of
     * {@link REFERENCE} and any other one weighs by its walls.
     */
    readonly kg?: number;
  }

  /**
   * Declare an empty bag of a kind standing on the origin, its wide face toward `+Z`.
   *
   * It has `rest`, `inside`, `mouth` and the contacts that {@link Affordance} names for its kind
   * and its options. The `mouth` looks out of the bag, as that of every vessel. A tote's handle
   * stands on its front wall and its strap on the back one. The controls are `lid` of every bag but a tote, `telescope` of a suitcase,
   * `leftWheel` and `rightWheel` with `wheels`, and `zipSlide` with `zip`. The zip does not lock
   * the lid, so an author opens it first.
   *
   * @param params What differs from the reference bag of its kind.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareBagPart(params, REFERENCE);
  }
}
