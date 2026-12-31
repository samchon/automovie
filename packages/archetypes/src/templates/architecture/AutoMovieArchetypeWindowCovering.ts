import type { AutoMovieModelUnit, IAutoMovieCompilerLocation, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMovieModelYieldSheet, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { WINDOW_COVERING_CONSTANTS } from "../../internal/templates/window-covering/WINDOW_COVERING_CONSTANTS";
import { declareWindowCoveringPart } from "../../internal/templates/window-covering/declareWindowCoveringPart";


/** Declares a curtain's rod, its cloth or a venetian blind. */
export namespace AutoMovieArchetypeWindowCovering {
  /**
   * Contact places and articulations of the window coverings:
   *
   * - `track`: the slider of a curtain's left leading edge toward `+X`, by up
   *   to `drawTravel` metres. `trackRight` follows it toward `-X`.
   * - `leftRing0`, `rightRing0` and so on: the sliders of the rings, from the
   *   leading edge outward, which follow `track`. The outermost ring of each side
   *   stays where it is; with ten spacings it is ring 10.
   * - `leftHook0`, `rightHook0` and so on: the lowest points of the rings in the
   *   same order, where the cloth's heading hangs, `+Y` down.
   * - `leftHemFoot`, `rightHemFoot`: the outer lower corners of the leading
   *   hems, where the cloth's lower corners are tied, `+Y` down.
   * - `leftDrawEdge`, `rightDrawEdge`: the leading edges of the two stiff hems,
   *   pinched to draw the curtain.
   * - `wand`: the curtain's draw wand, hanging from the left leading hem.
   * - `heading`, `lowerHem`: the upper and the lower edge of the cloth.
   * - `eyelet0` and so on: the places of the heading that hang from the hooks,
   *   evenly from its `+X` end.
   * - `leftCorner`, `rightCorner`: the lower corners of the cloth, the left one
   *   toward `+X`.
   * - `lift`: the slider of the blind's bottom bar upward, in metres, until the
   *   slats lie stacked below the head rail.
   * - `slatLift0` and so on: the slats' sliders from the lowest slat up, each
   *   carried along by `lift` once the stack below reaches the slat.
   * - `cordPull`: the slider of the lift cord's tassel downward, which moves as
   *   far as `lift` rises. A state names either of the two.
   * - `slatTilt`: the blind's tilt wand turned about its own axis either way,
   *   in degrees; `slat0` and so on turn each slat with it about its own long
   *   axis.
   * - `tiltWand`: the blind's tilt wand.
   * - `liftCord`: the tassel at the end of the blind's lift cord, pulled down
   *   to raise the slats.
   * - `bottomBar`: the front of the blind's bottom bar.
   */
  export type Affordance =
    | "track"
    | "trackRight"
    | `${"left" | "right"}${"Ring" | "Hook"}${number}`
    | `${"left" | "right"}${"HemFoot" | "DrawEdge"}`
    | "wand"
    | "heading"
    | "lowerHem"
    | `eyelet${number}`
    | `${"left" | "right"}Corner`
    | "lift"
    | "cordPull"
    | "slatTilt"
    | `slat${number}`
    | `slatLift${number}`
    | "tiltWand"
    | "liftCord"
    | "bottomBar";

  /**
   * Measurements of a curtain's rod, in metres: its `width` and diameter, its
   * `mountHeight` above the floor and `wallGap` before the wall, the
   * `panelWidth` each closed side covers from the middle to its fixed ring, the
   * stiff leading hem with its hanging length `drop`, the way `drawTravel` each
   * leading edge draws and the wand.
   */
  export type CurtainDimension =
    | "width"
    | "drop"
    | "mountHeight"
    | "wallGap"
    | "panelWidth"
    | "hemWidth"
    | "hemThickness"
    | "rodDiameter"
    | "drawTravel"
    | "wandLength"
    | "wandDiameter";

  /**
   * Measurements of one side's cloth: its flat `width` and hanging `length`
   * with its `thickness` in metres, and `arealMass` in kilograms a square
   * metre.
   */
  export type CurtainPanelDimension =
    | "width"
    | "length"
    | "thickness"
    | "arealMass";

  /**
   * Measurements of a venetian blind, in metres except the whole number
   * `slatCount` and `tiltTravel` in degrees: `width`, lowered `drop`, head rail
   * top height `mountHeight`, head rail, slats with the `stackPitch` each takes
   * up when raised, bottom bar, tilt wand, and the lift cord with its tassel.
   */
  export type BlindsDimension =
    | "width"
    | "drop"
    | "mountHeight"
    | "headHeight"
    | "headDepth"
    | "slatCount"
    | "slatDepth"
    | "slatThickness"
    | "stackPitch"
    | "bottomHeight"
    | "tiltTravel"
    | "wandLength"
    | "wandDiameter"
    | "cordLength"
    | "cordDiameter"
    | "tasselLength"
    | "tasselDiameter";

  /**
   * Every measurement of all kinds, plus the `mass` in kilograms: stated for a
   * rod or a blind, computed for a cloth.
   */
  export type Dimension =
    | CurtainDimension
    | CurtainPanelDimension
    | BlindsDimension
    | "spacings"
    | "mass";

  /** Units of every measurement. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    WINDOW_COVERING_CONSTANTS.WINDOW_COVERING_UNITS;

  /**
   * The parts of a curtain's rod that have a color of their own: the `rod` with
   * its finials and brackets, the `rings`, the leading `hems` and the `wand`.
   */
  export type CurtainColored = "rod" | "rings" | "hems" | "wand";

  /** One side's cloth has one color. */
  export type CurtainPanelColored = "cloth";

  /**
   * The parts of a blind that have a color of their own: the `slats` with the
   * head rail and the bottom bar, the `fittings` that tilt and lock, the
   * `handles`, which are the wand and the tassel, and the `cords`.
   */
  export type BlindsColored = "slats" | "fittings" | "handles" | "cords";

  /** The authored colors of each kind whose author states none. */
  export const COLORS: Readonly<{
    curtain: Readonly<Record<CurtainColored, string>>;
    curtainPanel: Readonly<Record<CurtainPanelColored, string>>;
    blinds: Readonly<Record<BlindsColored, string>>;
  }> = WINDOW_COVERING_CONSTANTS.WINDOW_COVERING_COLORS;

  /** Measurements of a curtain's rod. */
  export interface ICurtainParams extends Record<CurtainDimension, number> {
    /** Optional level of detail for the model. */
    readonly detail?: "low" | "high";

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Selects the rod with its rings, leading hems and wand. */
    kind: "curtain";

    /** Mass without the cloth, kilograms. */
    mass: number;

    /**
     * Equal spacings between the rings of one side, which has one ring more;
     * ten when absent.
     *
     * @minimum 1
     */
    spacings?: number;

    /** The rod's rings, finials and brackets; estimated ones when absent. */
    fittings?: Partial<ICurtainFittings>;

    /** What differs from the rod's {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<CurtainColored, string>>>;

    /** Scene object ID, defaulting to `windowCovering`. */
    id?: string;
  }

  /** A curtain rod's fittings, each over the rod's diameter. */
  export interface ICurtainFittings {
    /** Radius of a ring to the middle of its bar; the rod passes through it. */
    ring: number;

    /** Radius of a ring's bar. */
    tube: number;

    /** Radius of the ball at each end of the rod. */
    finial: number;

    /** Radius of the arm from each end of the rod to the wall. */
    bracket: number;
  }

  /** Measurements of one side's cloth. */
  export interface ICurtainPanelParams extends Record<
    CurtainPanelDimension,
    number
  > {
    /** Optional level of detail for the model. */
    readonly detail?: "low" | "high";

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Selects the cloth. */
    kind: "curtainPanel";

    /**
     * Equal spacings between the eyelets of the heading, as many as the rod has
     * between its rings; ten when absent.
     *
     * @minimum 1
     */
    spacings?: number;

    /** The measured fabric; without it the cloth stays flat and stiff. */
    cloth?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /** What differs from the cloth's {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<CurtainPanelColored, string>>>;

    /** Scene object ID, defaulting to `windowCovering`. */
    id?: string;
  }

  /** Measurements of a venetian blind. */
  export interface IBlindsParams extends Record<BlindsDimension, number> {
    /** Optional level of detail for the model. */
    readonly detail?: "low" | "high";

    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** Selects the venetian blind. */
    kind: "blinds";

    /** Mass in kilograms. */
    mass: number;

    /** How it is made; what is absent is as in {@link BLINDS_BUILD}. */
    build?: Partial<IBlindsBuild>;

    /** What differs from the blind's {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<BlindsColored, string>>>;

    /** Scene object ID, defaulting to `windowCovering`. */
    id?: string;
  }

  /** How a blind's cords and fittings hang from its head rail. */
  export interface IBlindsBuild {
    /** The ladder cords from the middle to either side, of the width. */
    ladder: number;

    /** A ladder cord's diameter, of the lift cord's. */
    ladderCord: number;

    /** The tilter's and the cord lock's sides, of the head rail's height. */
    fitting: number;

    /** Those two from the head rail's ends, of its height. */
    inset: number;

    /**
     * The tassel's outline from its foot up: how high each place lies, of the
     * tassel's length, and its width there, of the tassel's diameter.
     */
    tassel: readonly { readonly at: number; readonly width: number }[];
  }

  /** The build of a blind whose author states none; the sizes are estimates. */
  export const BLINDS_BUILD: Readonly<IBlindsBuild> = WINDOW_COVERING_CONSTANTS.BLINDS_BUILD;

  /** Source location, required kind and the measurements of that kind. */
  export type IParams = ICurtainParams | ICurtainPanelParams | IBlindsParams;

  /**
   * The kinds of window covering:
   *
   * - `curtain`: the rod, whose rings and leading hems draw to both sides.
   * - `curtainPanel`: the loose cloth of one side.
   * - `blinds`: a venetian blind with slats that tilt and rise.
   */
  export type Kind = "curtain" | "curtainPanel" | "blinds";

  /** Lists the kind values accepted by `IPartParams`. */
  export const KINDS: readonly Kind[] = WINDOW_COVERING_CONSTANTS.WINDOW_COVERING_KINDS;

  /** No kind has a sourced sampling range. */
  export const BANDS: Readonly<{
    curtain: Readonly<Partial<Record<CurtainDimension, IAutoMovieModelBand>>>;
    curtainPanel: Readonly<
      Partial<Record<CurtainPanelDimension, IAutoMovieModelBand>>
    >;
    blinds: Readonly<Partial<Record<BlindsDimension, IAutoMovieModelBand>>>;
  }> = WINDOW_COVERING_CONSTANTS.WINDOW_COVERING_BANDS;

  /**
   * One layout for each kind for display and for callers without a measured
   * product. Its sizes are estimates that an author can state over. The cloth
   * is as wide as the closed rod's hooks stand apart, and supplies the defaults
   * when declaring a part.
   */
  export const REFERENCE: Readonly<{
    curtain: Readonly<Record<CurtainDimension | "mass", number>>;
    curtainPanel: Readonly<Record<CurtainPanelDimension, number>>;
    blinds: Readonly<Record<BlindsDimension | "mass", number>>;
  }> = WINDOW_COVERING_CONSTANTS.WINDOW_COVERING_REFERENCE;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** What a window covering part is made to. */
  export type IPartParams = ICurtainPartParams | ICurtainPanelPartParams | IBlindsPartParams;

  /** What a curtain rod part is made to: any size over {@link REFERENCE}. */
  export interface ICurtainPartParams
    extends IPartOptions,
      Readonly<
        Partial<Record<CurtainDimension, IAutoMovieModelDeclaration.IBind<number, string>>>
      > {
    readonly kind: "curtain";

    /** Its mass without the cloth, kilograms. */
    readonly mass?: number;

    /**
     * Equal spacings between the rings of one side; ten when absent.
     *
     * @minimum 1
     */
    readonly spacings?: number;

    /** What differs from the estimated rings, finials and brackets. */
    readonly fittings?: Readonly<Partial<ICurtainFittings>>;

    /** What differs from the rod's {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<CurtainColored, string>>>;
  }

  /** What a cloth part is made to: any size over {@link REFERENCE}. */
  export interface ICurtainPanelPartParams
    extends IPartOptions,
      Readonly<
        Partial<Record<CurtainPanelDimension, IAutoMovieModelDeclaration.IBind<number, string>>>
      > {
    readonly kind: "curtainPanel";

    /**
     * Equal spacings between the eyelets of the heading; ten when absent.
     *
     * @minimum 1
     */
    readonly spacings?: number;

    /** The measured fabric; without it the cloth stays flat and stiff. */
    readonly cloth?: Pick<IAutoMovieModelYieldSheet, "fabric" | "source">;

    /** What differs from the cloth's {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<CurtainPanelColored, string>>>;
  }

  /** What a venetian blind part is made to: any size over {@link REFERENCE}. */
  export interface IBlindsPartParams
    extends IPartOptions,
      Readonly<
        Partial<
          Record<
            Exclude<BlindsDimension, "slatCount" | "stackPitch">,
            IAutoMovieModelDeclaration.IBind<number, string>
          >
        >
      > {
    readonly kind: "blinds";

    /** Its mass, kilograms. */
    readonly mass?: number;

    /**
     * How many slats it has.
     *
     * @type uint32
     * @minimum 1
     */
    readonly slatCount?: number;

    /** The height that each raised slat takes up in the stack, metres. */
    readonly stackPitch?: number;

    /** What differs from {@link BLINDS_BUILD}. */
    readonly build?: Readonly<Partial<IBlindsBuild>>;

    /** What differs from the blind's {@link COLORS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<BlindsColored, string>>>;
  }

  /** What every window covering part shares. */
  export interface IPartOptions {
    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a window covering as a part whose controls, ports and sites carry the names of
   * {@link Affordance}. Its `base` port is on the floor under the middle of a rod or a blind, or
   * in the middle of the heading of a cloth.
   *
   * The cloth drapes as a fabric sheet when `cloth` states its measured fabric, and stays
   * stiff when absent. In a blind `lift` leads and `cordPull` goes with it.
   */
  export function part(params: IPartParams): IAutoMoviePartAssembly {
    return declareWindowCoveringPart(params);
  }
}
