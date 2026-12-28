import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { DESK_TOOLS_BUILDS } from "../../../internal/desk-tools/DESK_TOOLS_BUILDS";
import { DESK_TOOLS_COLORS } from "../../../internal/desk-tools/DESK_TOOLS_COLORS";
import { DESK_TOOLS_DRESSES } from "../../../internal/desk-tools/DESK_TOOLS_DRESSES";
import { DESK_TOOLS_REFERENCE } from "../../../internal/desk-tools/DESK_TOOLS_REFERENCE";
import { DESK_TOOLS_UNITS } from "../../../internal/desk-tools/DESK_TOOLS_UNITS";
import { FOLDER_COLOR } from "../../../internal/desk-tools/FOLDER_COLOR";
import { createFileFolder } from "../../../internal/desk-tools/createFileFolder";
import { createInkPad } from "../../../internal/desk-tools/createInkPad";
import { createRubberStamp } from "../../../internal/desk-tools/createRubberStamp";
import { createStapler } from "../../../internal/desk-tools/createStapler";
import { detailDeskTools } from "../../../internal/desk-tools/detailDeskTools";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareFileFolderPart } from "../../../internal/household-parts/declareFileFolderPart";
import { declareInkPadPart } from "../../../internal/household-parts/declareInkPadPart";
import { declareRubberStampPart } from "../../../internal/household-parts/declareRubberStampPart";
import { declareStaplerPart } from "../../../internal/household-parts/declareStaplerPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Declares a stapler, a rubber stamp, an ink pad and a file folder. */
export namespace AutoMovieArchetypeDeskTools {
  /**
   * Declare a desk tool resting on the desk at Y zero.
   *
   * @param params The required kind, source location, optional scene ID and
   *   that kind's authored dimensions.
   * @param seed Decides nothing here, since no size is drawn.
   * @returns A model declaration for the compiler.
   */
  export function create(
    { detail, ...params }: AutoMovieArchetypeDeskTools.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeDeskTools.Affordance,
    AutoMovieArchetypeDeskTools.Dimension
  > {
    return dressModel(
      createKind(params, seed),
      detail,
      DESK_TOOLS_DRESSES[params.kind],
      () => detailDeskTools(params),
    );
  }

  /**
   * The four kinds:
   *
   * - `stapler`: a hinged desk stapler.
   * - `rubberStamp`: a hand stamp.
   * - `inkPad`: a lidded ink pad.
   * - `fileFolder`: a two-cover folder.
   */
  export type Kind = "stapler" | "rubberStamp" | "inkPad" | "fileFolder";

  /**
   * Places and joints:
   *
   * - `pressTop`: the stapler's arm, turned down to the anvil; `push`: where
   *   the palm bears on it.
   * - `capLift`: the stapler's cap, lifted off the magazine; `magazine`: the
   *   channel a strip of staples is laid in.
   * - `mouth`, `rest`: the paper mouth and the face on the desk.
   * - `grip`, `stampFace`: the stamp's grip and printing face.
   * - `lid`, `lidEdge`, `padFace`: the ink pad's hinged lid, the edge that lifts
   *   it and the inked face.
   * - `frontCover`, `coverEdge`: the folder's opening cover and its fore edge.
   * - `spine`, `tabGrip`: the folder's back fold and pinched tab.
   */
  export type Affordance =
    | "pressTop"
    | "push"
    | "capLift"
    | "magazine"
    | "mouth"
    | "rest"
    | "grip"
    | "stampFace"
    | "lid"
    | "lidEdge"
    | "padFace"
    | "frontCover"
    | "coverEdge"
    | "spine"
    | "tabGrip";

  /** The stapler's measurements, metres except `mass` in kilograms. */
  export type StaplerDimension =
    | "length"
    | "width"
    | "baseHeight"
    | "armHeight"
    | "throatHeight"
    | "mass";

  /** The stamp's measurements. */
  export type StampDimension =
    | "faceWidth"
    | "faceDepth"
    | "baseHeight"
    | "handleHeight"
    | "handleDiameter"
    | "mass";

  /** The ink pad's measurements. */
  export type InkPadDimension =
    | "width"
    | "depth"
    | "trayHeight"
    | "padThickness"
    | "lidHeight"
    | "inset"
    | "mass";

  /** The folder's measurements. */
  export type FolderDimension =
    | "width"
    | "depth"
    | "coverThickness"
    | "spineHeight"
    | "tabWidth"
    | "tabLength"
    | "mass";

  /**
   * Every measurement of any kind:
   *
   * - `length`, `width`, `depth`: the footprint.
   * - `baseHeight`, `armHeight`, `throatHeight`: the stapler's and stamp's
   *   stacked heights.
   * - `faceWidth`, `faceDepth`, `handleHeight`, `handleDiameter`: the stamp.
   * - `trayHeight`, `lidHeight`, `inset`: the ink pad's case and how far the pad
   *   lies inside it; `padThickness`: how far the pad stands above the tray.
   * - `coverThickness`, `spineHeight`, `tabWidth`, `tabLength`: the folder.
   * - `mass`: the whole tool.
   */
  export type Dimension =
    | StaplerDimension
    | StampDimension
    | InkPadDimension
    | FolderDimension;

  function createKind(
    params: AutoMovieArchetypeDeskTools.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeDeskTools.Affordance,
    AutoMovieArchetypeDeskTools.Dimension
  > {
    switch (params.kind) {
      case "stapler":
        return createStapler(params, seed);
      case "rubberStamp":
        return createRubberStamp(params, seed);
      case "inkPad":
        return createInkPad(params, seed);
      case "fileFolder":
        return createFileFolder(params, seed);
    }
  }

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    DESK_TOOLS_UNITS;

  /** No kind has a measured range; the author states every value. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { stapler: {}, rubberStamp: {}, inkPad: {}, fileFolder: {} };

  /** One layout of each kind. */
  export interface IReference {
    /** One stapler. */
    readonly stapler: Readonly<Record<StaplerDimension, number>>;

    /** One stamp. */
    readonly rubberStamp: Readonly<Record<StampDimension, number>>;

    /** One ink pad. */
    readonly inkPad: Readonly<Record<InkPadDimension, number>>;

    /** One folder. */
    readonly fileFolder: Readonly<Record<FolderDimension, number>>;
  }

  /**
   * One layout for each, for display and for callers without a measured
   * specimen. Its sizes are estimates. Pass it, or your own, to {@link create}.
   */
  export const REFERENCE: IReference = DESK_TOOLS_REFERENCE;

  /** How a stapler is made. */
  export interface IStaplerBuild {
    /** Depth of the post the arm turns on, of the length. */
    post: number;

    /** Width of that post, of the stapler's. */
    pedestal: number;

    /** Height of the anvil, of the throat's. */
    anvil: number;

    /** Depth of the anvil, of the stapler's length. */
    anvilDepth: number;

    /** The channel that holds the staples. */
    magazine: IMagazine;

    /** Length of the strip of staples in it, of the stapler's. */
    staples: number;

    /** How the strip fills the channel. */
    strip: IStrip;

    /** How far the cap lifts off the magazine, degrees. */
    opening: number;
  }

  /** A strip of staples in its channel. */
  export interface IStrip {
    /** Its width, of the channel's inside. */
    width: number;

    /** Its height, of the channel's inside. */
    height: number;
  }

  /** A stapler's magazine. */
  export interface IMagazine {
    /** Its length, of the stapler's. */
    length: number;

    /** Its width, of the stapler's. */
    width: number;

    /** Its height, of the arm's; the cap is the rest. */
    height: number;

    /** Thickness of its steel, of the stapler's width. */
    wall: number;
  }

  /** How a stamp is made. */
  export interface IStampBuild {
    /** Height of the rubber die, of the mount's with it. */
    die: number;

    /** The turned handle from its foot to its top. */
    handle: readonly ITurning[];
  }

  /** One row of a turned handle. */
  export interface ITurning {
    /** Its height, of the handle's. */
    at: number;

    /** Its radius, of the handle's widest. */
    radius: number;
  }

  /** How an ink pad is made. */
  export interface IInkPadBuild {
    /** Thickness of the tray's floor, of its height. */
    floor: number;

    /** Height of the lid's rim, of the lid's. */
    lip: number;

    /** Thickness of both rims, of the pad's inset from the case's edge. */
    wall: number;

    /** How far the lid opens, degrees. */
    opening: number;
  }

  /** The build of each kind; a folder has only its dimensions and its color. */
  export interface IBuilds {
    stapler: IStaplerBuild;
    rubberStamp: IStampBuild;
    inkPad: IInkPadBuild;
  }

  /** The builds of tools whose author states none; the sizes are estimates. */
  export const BUILDS: Readonly<IBuilds> = DESK_TOOLS_BUILDS;

  /**
   * What of a stapler has a color of its own:
   *
   * - `body`: the base and the post.
   * - `steel`: the anvil, the magazine and the staples.
   * - `cap`: the cap.
   */
  export type StaplerColored = "body" | "steel" | "cap";

  /**
   * What of a rubber stamp has a color of its own:
   *
   * - `die`: the rubber die.
   * - `mount`: the mount.
   * - `handle`: the handle.
   */
  export type StampColored = "die" | "mount" | "handle";

  /**
   * What of an ink pad has a color of its own:
   *
   * - `case`: the tray and the lid.
   * - `pad`: the inked felt.
   */
  export type InkPadColored = "case" | "pad";

  /** The colors of each kind, as `#rrggbb`. */
  export interface IColors {
    /** A stapler. */
    stapler: Readonly<Record<StaplerColored, string>>;

    /** A rubber stamp. */
    rubberStamp: Readonly<Record<StampColored, string>>;

    /** An ink pad. */
    inkPad: Readonly<Record<InkPadColored, string>>;
  }

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<IColors> = DESK_TOOLS_COLORS;

  /** The color of a folder whose author states none; it is authored. */
  export const COLOR: string = FOLDER_COLOR;

  /** Source position and optional scene ID of any kind. */
  export interface IShared {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `deskTools`. */
    id?: string;
  }

  /** The stapler's parameters. */
  export interface IStaplerParams
    extends IShared, Record<StaplerDimension, number> {
    /** Selects the stapler. */
    kind: "stapler";

    /** What the stapler is made to, over {@link BUILDS}. */
    build?: Partial<IStaplerBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<StaplerColored, string>>>;
  }

  /** The stamp's parameters. */
  export interface IStampParams
    extends IShared, Record<StampDimension, number> {
    /** Selects the stamp. */
    kind: "rubberStamp";

    /** What the stamp is made to, over {@link BUILDS}. */
    build?: Partial<IStampBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<StampColored, string>>>;
  }

  /** The ink pad's parameters. */
  export interface IInkPadParams
    extends IShared, Record<InkPadDimension, number> {
    /** Selects the ink pad. */
    kind: "inkPad";

    /** What the ink pad is made to, over {@link BUILDS}. */
    build?: Partial<IInkPadBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<InkPadColored, string>>>;
  }

  /** The folder's parameters. */
  export interface IFolderParams
    extends IShared, Record<FolderDimension, number> {
    /** Selects the folder. */
    kind: "fileFolder";

    /** Color of the card, as `#rrggbb`; {@link COLOR} when absent. */
    color?: string;
  }

  /** Any kind's parameters. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & (
    | IStaplerParams
    | IStampParams
    | IInkPadParams
    | IFolderParams
  );

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = {
    kind: kindsOf<Kind>({
      stapler: true,
      rubberStamp: true,
      inkPad: true,
      fileFolder: true,
    }),
  } as const;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Sizes, making, colors and mass of a stapler. */
  export interface IStaplerPartParams
    extends Readonly<Partial<Record<Exclude<StaplerDimension, "mass">, PartMeasure>>> {
    /** Selects the stapler, also when absent. */
    readonly kind?: "stapler";

    /** What it is made to, over {@link BUILDS}. */
    readonly build?: Readonly<Partial<IStaplerBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<StaplerColored, string>>>;

    /** Mass, kilograms. Absent, the stapler of {@link REFERENCE} has its own and any other one weighs by its materials. */
    readonly kg?: number;
  }

  /** Sizes, making, colors and mass of a rubber stamp. */
  export interface IStampPartParams
    extends Readonly<Partial<Record<Exclude<StampDimension, "mass">, PartMeasure>>> {
    /** Selects the stamp. */
    readonly kind: "rubberStamp";

    /** What it is made to, over {@link BUILDS}. Its handle has two rows at least. */
    readonly build?: Readonly<Partial<IStampBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<StampColored, string>>>;

    /** Mass, kilograms. Absent, the stamp of {@link REFERENCE} has its own and any other one weighs by its materials. */
    readonly kg?: number;
  }

  /** Sizes, making, colors and mass of an ink pad. */
  export interface IInkPadPartParams
    extends Readonly<Partial<Record<Exclude<InkPadDimension, "mass">, PartMeasure>>> {
    /** Selects the ink pad. */
    readonly kind: "inkPad";

    /** What it is made to, over {@link BUILDS}. */
    readonly build?: Readonly<Partial<IInkPadBuild>>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<InkPadColored, string>>>;

    /** Mass, kilograms. Absent, the ink pad of {@link REFERENCE} has its own and any other one weighs by its materials. */
    readonly kg?: number;
  }

  /** Sizes, color and mass of a file folder. */
  export interface IFolderPartParams
    extends Readonly<Partial<Record<Exclude<FolderDimension, "mass">, PartMeasure>>> {
    /** Selects the folder. */
    readonly kind: "fileFolder";

    /** Color of the card, as `#rrggbb`; {@link COLOR} when absent. */
    readonly color?: string;

    /** Mass, kilograms. Absent, the folder of {@link REFERENCE} has its own and any other one weighs by its materials. */
    readonly kg?: number;
  }

  /** What any kind is made of as a part. */
  export type IPartParams =
    | IStaplerPartParams
    | IStampPartParams
    | IInkPadPartParams
    | IFolderPartParams;

  /**
   * Declare a desk tool that rests on the origin.
   *
   * - `stapler`: `pressTop` turns its arm down to the anvil and `capLift` lifts the cap off the
   *   `magazine`. The palm bears on `push`, paper enters the `mouth`, and `rest` is its foot.
   * - `rubberStamp`: on its `stampFace`, held by its `grip`.
   * - `inkPad`: shut. `lid` opens it by the `lidEdge` over the `padFace`.
   * - `fileFolder`: shut, its `spine` at `-X`. `frontCover` opens it by the `coverEdge`, and
   *   `tabGrip` is on the back cover.
   *
   * @param params The kind and what differs from {@link REFERENCE} and {@link BUILDS}.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    switch (params.kind) {
      case undefined:
      case "stapler":
        return declareStaplerPart(params, REFERENCE.stapler, BUILDS.stapler);
      case "rubberStamp":
        return declareRubberStampPart(params, REFERENCE.rubberStamp, BUILDS.rubberStamp);
      case "inkPad":
        return declareInkPadPart(params, REFERENCE.inkPad, BUILDS.inkPad);
      case "fileFolder":
        return declareFileFolderPart(params, REFERENCE.fileFolder);
    }
  }
}
