import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { dressModel } from "../../../internal/detail-forms/dressModel";
import { declareCameraPart } from "../../../internal/device-forms/declareCameraPart";
import { CAMERA_BUILD } from "../../../internal/handheld-electronics/CAMERA_BUILD";
import { CAMERA_COLORS } from "../../../internal/handheld-electronics/CAMERA_COLORS";
import { CAMERA_MODELS } from "../../../internal/handheld-electronics/CAMERA_MODELS";
import { CAMERA_UNITS } from "../../../internal/handheld-electronics/CAMERA_UNITS";
import { createCameraArchetype } from "../../../internal/handheld-electronics/createCameraArchetype";
import { FITTING_DETAILS } from "../../../internal/prop-detail/FITTING_DETAILS";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/**
 * Constructs a compact camera with a shutter key that presses, a glass lens in
 * its barrel and separate viewing and handling contacts.
 */
export namespace AutoMovieArchetypeCamera {
  /**
   * Build an upright compact camera with the lens facing model `+Z`.
   *
   * The grip bar and shutter sit on `-X`, and the `support` grasp faces down
   * from the far `+X` edge. The rear `face` faces `-Z`. The lens frame is
   * at the recorded overall depth.
   *
   * @param params Source, optional scene id, a catalogue selection or the
   *   author's own sizes, and the build.
   * @param seed Draw a complete row when the selection is open.
   * @returns An upright device declaration.
   */
  export function create(
    params: AutoMovieArchetypeCamera.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeCamera.Affordance,
    AutoMovieArchetypeCamera.Dimension
  > {
    const { detail, ...physical } = params;
    return dressModel(
      createCameraArchetype(physical, seed),
      detail,
      FITTING_DETAILS.camera,
    );
  }

  /**
   * A compact camera as a composable part: the catalogue `model`, or the author's own sizes.
   *
   * It stands as {@link create} stands it, and its places have the names of
   * {@link Affordance}, the shutter key's top among them. A published mass holds for the
   * published sizes, and any other camera weighs by its matter unless `kg` states it.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCameraPart(params);
  }

  /** A number or an expression over the enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** The camera and what differs from it. */
  export interface IPartParams
    extends Readonly<Partial<Record<Exclude<Dimension, "mass">, PartMeasure>>> {
    /** The catalogue camera, `grIII` when absent. */
    readonly model?: Model;
    readonly build?: Readonly<Partial<IBuild>>;

    /** Mass of the whole camera, kilograms. */
    readonly kg?: number;
  }

  /* The parameters and affordance identifiers of {@link AutoMovieArchetypeCamera}. */
  /** Recorded Ricoh GR III (`grIII`) and Fujifilm X100VI (`x100vi`) bodies. */
  export type Model = keyof typeof CAMERA_MODELS;

  /**
   * Catalogue body width, height and lens-free thickness and overall depth in metres and mass in
   * kilograms.
   */
  export type Dimension = "height" | "mass" | "thickness" | "width" | "depth";

  /**
   * The affordance ids. The camera stands upright with the lens toward `+Z` and
   * the grip bar on `-X`, the photographer's right:
   *
   * - `grip`: the round grip bar at the body's `-X` end, a handle the right hand
   *   holds in a power grip across the body's `thickness`, the body's full
   *   `height` long. Its frame sits halfway up with `+X` up the bar and `+Y`
   *   out along `-X`; the grasp exists at one turn only.
   * - `support`: the lower outer edge at the `+X` end, where the left thumb and
   *   index finger brace the body from below in a precision grip across its
   *   `height`. Its frame has `+Y` down and `+X` along `+Z`.
   * - `lens`: the lens's front, at the recorded overall depth, a working
   *   surface whose `+Y` points out along `+Z`.
   * - `face`: the rear screen on the `-Z` face, a surface whose `+Y` points out
   *   along `-Z`, as large as the build's `display`, read with its `+X` toward
   *   `-X`.
   * - `button`: the shutter key in the top of the grip bar, an unrotated button
   *   the right index finger presses down into the bar.
   * - `viewfinder`: the window over the screen that the eye looks into, framed
   *   like `face`; present only on a camera built with one.
   */
  export type Affordance =
    | "button"
    | "buttonPush"
    | "grip"
    | "lens"
    | "face"
    | "support"
    | "viewfinder";

  /** A maker's camera or one of the author's own sizes. */
  export type IParams = AutoMovieArchetypeDetail.IOptions & (IPublishedParams | ISpecimenParams);

  /** Optional scene ID and a whole compact-camera catalogue entry. */
  export interface IPublishedParams extends ICommonParams {
    sizes?: "published";

    /**
     * Selects the paired body dimensions and mass. The X100VI is built with a
     * viewfinder and the GR III without one; a camera left to the seed has none.
     */
    model?: Model;
  }

  /** A camera of the author's own sizes. */
  export interface ISpecimenParams
    extends ICommonParams, Record<Dimension, number> {
    sizes: "specimen";
  }

  /** What every camera takes. */
  export interface ICommonParams {
    location?: IAutoMovieCompilerLocation;
    /** Scene object ID, defaulting to `device`. */
    id?: string;

    /** How it is made; what is absent is as in {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** How a compact camera is made. */
  export interface IBuild {
    /** Depth of the piece between the round bar and the body, of the thickness. */
    shoulder: number;

    /** Width of that piece, of the thickness. */
    shoulderWidth: number;

    /**
     * The barrel's diameter of the body's height, its glass of the barrel's
     * diameter and how far the glass lies back, of the barrel's length. Its middle
     * stands `x` toward `+X` and `y` up from the body's, of the width and the height;
     * 0 when absent.
     */
    lens: { diameter: number; glass: number; set: number; x?: number; y?: number };

    /**
     * The shutter key: the `diameter` of its well, its depth and its stroke, of
     * the thickness, the `key`'s own diameter of the well's, and the `room`
     * under it in strokes, at least one.
     */
    shutter: {
      diameter: number;
      depth: number;
      travel: number;
      key: number;
      room: number;
    };

    /**
     * The rear screen, of the width and the height. Its middle stands `x` toward
     * `+X` and `y` up from the body's; 0 when absent.
     */
    display: { width: number; height: number; x?: number; y?: number };

    /** The viewfinder's window through the body; null without one. */
    viewfinder: IWindow | null;
  }

  /**
   * A window: its middle's `x` from the body's middle toward `+X` of the width,
   * its height `y` of the height, and its sizes of both.
   */
  export interface IWindow {
    x: number;
    y: number;
    width: number;
    height: number;
  }

  /** The build where the author states none; its sizes are estimates. */
  export const BUILD: Readonly<IBuild> = CAMERA_BUILD;

  /** What has a colour of its own. */
  export type Colored = "body" | "key" | "barrel" | "glass" | "display";

  /** The authored colours of a compact camera whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = CAMERA_COLORS;

  /** Units of every dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = CAMERA_UNITS;

  /** Each model's sizes and mass as its maker states them, taken whole. */
  export const MODELS: Readonly<
    Record<Model, Readonly<Partial<Record<Dimension, number>>>>
  > = CAMERA_MODELS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { model: kindsOf<Model>(MODELS) } as const;
}
