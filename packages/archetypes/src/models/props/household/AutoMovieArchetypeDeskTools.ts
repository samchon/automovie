import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { DESK_TOOLS_REFERENCE } from "../../../internal/desk-tools/DESK_TOOLS_REFERENCE";
import { DESK_TOOLS_UNITS } from "../../../internal/desk-tools/DESK_TOOLS_UNITS";
import { createFileFolder } from "../../../internal/desk-tools/createFileFolder";
import { createInkPad } from "../../../internal/desk-tools/createInkPad";
import { createRubberStamp } from "../../../internal/desk-tools/createRubberStamp";
import { createStapler } from "../../../internal/desk-tools/createStapler";

/** Declares a stapler, a rubber stamp, an ink pad and a file folder. */
export namespace AutoMovieArchetypeDeskTools {
  /**
   * Declare a desk tool resting on the desk at Y zero.
   *
   * @param params The required kind, source location, optional scene ID and
   *   that kind's authored dimensions.
   * @param seed Optional seed recorded with the draw.
   * @returns A model declaration for the compiler.
   */
  export function create(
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
   * - `pressTop`: the stapler's arm, pressed down to the anvil.
   * - `throat`, `base`: the paper mouth and the face on the desk.
   * - `handle`, `stampFace`: the stamp's grip and printing face.
   * - `lid`, `padFace`: the ink pad's hinged lid and inked face.
   * - `frontCover`, `spine`, `tabGrip`: the folder's opening cover, back fold
   *   and pinched tab.
   */
  export type Affordance =
    | "pressTop"
    | "throat"
    | "base"
    | "handle"
    | "stampFace"
    | "lid"
    | "padFace"
    | "frontCover"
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
   * - `trayHeight`, `padThickness`, `lidHeight`, `inset`: the ink pad.
   * - `coverThickness`, `spineHeight`, `tabWidth`, `tabLength`: the folder.
   * - `mass`: the whole tool.
   */
  export type Dimension =
    | StaplerDimension
    | StampDimension
    | InkPadDimension
    | FolderDimension;

  /** Every measurement's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    DESK_TOOLS_UNITS;

  /** No kind has a measured range; every value is authored. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>>
  > = { stapler: {}, rubberStamp: {}, inkPad: {}, fileFolder: {} };

  /** One authored layout of each kind. */
  export interface IReference {
    /** One authored stapler. */
    readonly stapler: Readonly<Record<StaplerDimension, number>>;

    /** One authored stamp. */
    readonly rubberStamp: Readonly<Record<StampDimension, number>>;

    /** One authored ink pad. */
    readonly inkPad: Readonly<Record<InkPadDimension, number>>;

    /** One authored folder. */
    readonly fileFolder: Readonly<Record<FolderDimension, number>>;
  }

  /**
   * One authored layout for each, for display and for callers without a
   * measured specimen. Pass it, or your own, to {@link create}.
   */
  export const REFERENCE: IReference = DESK_TOOLS_REFERENCE;

  /** Source position and optional scene ID of any kind. */
  export interface IShared {
    /** Source position of the authored model declaration. */
    location: IAutoMovieCompilerLocation;

    /** Scene object ID, defaulting to `deskTools`. */
    id?: string;
  }

  /** The stapler's parameters. */
  export interface IStaplerParams
    extends IShared,
      Record<StaplerDimension, number> {
    /** Selects the stapler. */
    kind: "stapler";
  }

  /** The stamp's parameters. */
  export interface IStampParams
    extends IShared,
      Record<StampDimension, number> {
    /** Selects the stamp. */
    kind: "rubberStamp";
  }

  /** The ink pad's parameters. */
  export interface IInkPadParams
    extends IShared,
      Record<InkPadDimension, number> {
    /** Selects the ink pad. */
    kind: "inkPad";
  }

  /** The folder's parameters. */
  export interface IFolderParams
    extends IShared,
      Record<FolderDimension, number> {
    /** Selects the folder. */
    kind: "fileFolder";
  }

  /** Any kind's parameters. */
  export type IParams =
    | IStaplerParams
    | IStampParams
    | IInkPadParams
    | IFolderParams;
}
