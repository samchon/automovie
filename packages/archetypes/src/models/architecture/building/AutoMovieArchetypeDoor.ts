import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelBand,
} from "@automovie/interface";

import { CREATE_DOOR_MEASURES_BREAKING } from "../../../internal/building-openings/CREATE_DOOR_MEASURES_BREAKING";
import { CREATE_DOOR_MEASURES_HARDWARE } from "../../../internal/building-openings/CREATE_DOOR_MEASURES_HARDWARE";
import { CREATE_DOOR_MEASURES_KINDS } from "../../../internal/building-openings/CREATE_DOOR_MEASURES_KINDS";
import { CREATE_DOOR_MEASURES_PLATE } from "../../../internal/building-openings/CREATE_DOOR_MEASURES_PLATE";
import { CREATE_DOOR_MEASURES_PLATE_HEIGHT } from "../../../internal/building-openings/CREATE_DOOR_MEASURES_PLATE_HEIGHT";
import { CREATE_DOOR_MEASURES_PULL } from "../../../internal/building-openings/CREATE_DOOR_MEASURES_PULL";
import { CREATE_DOOR_MEASURES_PULL_HEIGHT } from "../../../internal/building-openings/CREATE_DOOR_MEASURES_PULL_HEIGHT";
import type { DoorDrawDimension } from "../../../internal/building-openings/DoorDrawDimension";
import type { CreateDoorMeasuresHardware } from "../../../internal/building-openings/CreateDoorMeasuresHardware";
import type { CreateDoorMeasuresKind } from "../../../internal/building-openings/CreateDoorMeasuresKind";
import { DOOR_BANDS } from "../../../internal/building-openings/DOOR_BANDS";
import { DOOR_UNITS } from "../../../internal/building-openings/DOOR_UNITS";
import type { ICreateDoorMeasuresPlate } from "../../../internal/building-openings/ICreateDoorMeasuresPlate";
import type { ICreateDoorMeasuresPull } from "../../../internal/building-openings/ICreateDoorMeasuresPull";
import { createDoorArchetype } from "../../../internal/building-openings/createDoorArchetype";

/** Creates framed doors with articulated leaves and named hand contacts. */
export namespace AutoMovieArchetypeDoor {
  /**
   * Creates a framed door with a moving leaf and matching hand contacts.
   *
   * The default is a right-hinged leaf with a lever. Select `sliding` to
   * produce a translating leaf with a pull bar on each face.
   *
   * The door stands in the `XY` plane with its threshold's middle at the
   * origin. A hinged leaf opens toward `+Z`, the side it is pulled from, about
   * the `hinge` on the side `hinge` names as seen from there; a sliding leaf
   * runs toward that side. The leaf, its hardware and the hardware's
   * affordances all move with the articulation, so a hand on the handle follows
   * the leaf's arc. The two levers or knobs share one spindle, the `latch`, a
   * `knob` articulation on the leaf: its travel presses both levers down or
   * turns both knobs to draw the latch.
   *
   * `pull` and `push` are where a hand takes the door from the `+Z` and the
   * `-Z` side. The fixed `aperture` describes the clear opening, while the
   * `push` and `pull` frames follow the moving hardware.
   *
   * @param params The kind, the hinge side, the hardware, the leaf's standard
   *   sizes, a latch's backset, a lever's style and any dimension the author
   *   fixes.
   * @param seed The seed that draws each size and style not given and every
   *   dimension left free inside its band. An environment can provide it.
   * @returns The model declaration for compiler.model.
   */
  export function create(
    params: AutoMovieArchetypeDoor.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeDoor.Affordance,
    DoorDrawDimension
  > {
    return createDoorArchetype(params, seed);
  }

  /**
   * The energy of a blow that breaks a hinged leaf out of its frame, joules.
   *
   * A ram's blow, measured on a softwood frame without reinforcement; no kick
   * was measured.
   */
  export const BREAKING: number = CREATE_DOOR_MEASURES_BREAKING;

  /** Chooses rotation about a hinge or translation along the frame. */
  export type Kind = CreateDoorMeasuresKind;
  /** Lists the leaf motions accepted by the factory. */
  export const KINDS: readonly Kind[] = CREATE_DOOR_MEASURES_KINDS;
  /** Chooses a lever, knob, or push plate and pull bar for a hinged leaf. */
  export type Hardware = CreateDoorMeasuresHardware;
  /** Lists the hardware choices accepted for a hinged leaf. */
  export const HARDWARE: readonly Hardware[] = CREATE_DOOR_MEASURES_HARDWARE;
  /** Default pull bar centre above the threshold, in metres. */
  export const PULL_HEIGHT: number = CREATE_DOOR_MEASURES_PULL_HEIGHT;
  /** Push plate centre above the threshold, in metres. */
  export const PLATE_HEIGHT: number = CREATE_DOOR_MEASURES_PLATE_HEIGHT;
  /** Model push plate width and height, in metres. */
  export const PLATE: Readonly<ICreateDoorMeasuresPlate> =
    CREATE_DOOR_MEASURES_PLATE;
  /** The pull bar's length and clearance from the leaf, an authored shape, metres. */
  export const PULL: Readonly<ICreateDoorMeasuresPull> =
    CREATE_DOOR_MEASURES_PULL;

  /**
   * The affordance ids:
   *
   * - `hinge`: a hinged leaf's axis; its travel swings the leaf toward `+Z`.
   * - `slide`: a sliding leaf's run toward the side `hinge` names, out past the
   *   frame, which has no jamb on that side.
   * - `aperture`: the clear opening, passed through along `+Z` or against it.
   * - `pull`: what a hand takes on the `+Z` face: the lever's arm, the knob, or
   *   the pull bar.
   * - `push`: what a hand takes on the `-Z` face: the lever's arm, the knob, the
   *   push plate of a hinged plate door, or a sliding door's pull bar.
   * - `latch`: the spindle that joins the two levers or knobs, a `knob`
   *   articulation on the face its axis points out of; its travel presses both
   *   levers down or turns both knobs, and `pull` and `push` ride it.
   * - `keyhole`: the optional deadbolt's lock cylinder socket on the `+Z` face,
   *   its `+Y` out along the insertion and turn axis; exists with a deadbolt.
   * - `deadboltThumbturn`: the optional deadbolt's thumbturn on the `-Z` face, a
   *   `knob` articulation whose `+Y` points out of the interior face; exists
   *   with a deadbolt.
   * - `knockPanel`: the exterior `+Z` face over the leaf's whole height, a surface
   *   a hand knocks on. It runs from the hinges' edge to the hardware or lock
   *   that reaches farthest from the latch edge. The caller picks the height that
   *   suits whoever knocks.
   */
  export type Affordance =
    | "hinge"
    | "leaf"
    | "slide"
    | "aperture"
    | "pull"
    | "push"
    | "latch"
    | "keyhole"
    | "deadboltThumbturn"
    | "knockPanel";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `width`, `height`, `thickness`: the leaf.
   * - `hardwareHeight`: the lever's or knob's axis above the floor.
   * - `backset`: the lever's or knob's axis, the push plate's centre or a sliding
   *   door's pull from the leaf's latch edge.
   * - `grip`: the length of a lever's arm, or a knob's diameter.
   * - `projection`: how far the lever's arm or the knob's centre stands off the
   *   leaf's face.
   * - `latchTurn`: the turn that draws the latch, degrees.
   * - `swing`: the widest opening, degrees.
   * - `force`: the reference opening force recorded with the model, newtons.
   * - `mass`: the leaf with its frame, kilograms.
   */
  export type Dimension =
    | "width"
    | "height"
    | "thickness"
    | "hardwareHeight"
    | "backset"
    | "grip"
    | "projection"
    | "latchTurn"
    | "swing"
    | "force"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = DOOR_UNITS;

  /** The leaf's nominal widths, ANSI/SDI A250.8's. */
  export type Width = "2ft10in" | "3ft0in";

  /** The leaf's nominal heights, ANSI/SDI A250.8's. */
  export type Height = "6ft8in" | "7ft0in";

  /** The leaf's thicknesses, ANSI/SDI A250.8's. */
  export type Thickness = "1-3/8in" | "1-3/4in";

  /** A cylindrical lock's backsets, the Schlage ND's. */
  export type Backset = "2-3/8in" | "2-3/4in";

  /** The Schlage ND lever styles read, each with its own length and projection. */
  export type Lever =
    | "ATH"
    | "BRK"
    | "BRW"
    | "LAT"
    | "LON"
    | "OME"
    | "RHO"
    | "SPA"
    | "TLR";

  /**
   * The parameters: the kind, the hinge side, the hardware, the picked sizes
   * and style, and any remaining free dimension fixed to a value inside its
   * band.
   */
  export type IParams = (IHingedParams | ISlidingParams) & { readonly location: IAutoMovieCompilerLocation };

  /** An optional deadbolt lock: its cylinder, thumbturn, rise and turn. */
  export interface IDeadbolt {
    /**
     * Height from the lever, knob or pull bar's centre up to the cylinder's
     * centre, metres.
     */
    rise: number;

    /** Diameter of the cylinder on the exterior leaf face, metres. */
    cylinderDiameter: number;

    /** How far the cylinder stands out of the exterior face, metres. */
    cylinderProjection: number;

    /** Length of the thumbturn's bar across its axis, metres. */
    thumbturnLength: number;

    /** Turn of the thumbturn from unlocked to locked, degrees. */
    turn: number;
  }

  /** A hinged leaf, selected by its hardware. */
  export type IHingedParams = ILeverParams | IKnobParams | IPlateParams;

  /** The parameters of a hinged leaf, which may carry a deadbolt. */
  interface IHingedSharedParams extends ISharedParams {
    /**
     * An optional deadbolt with its cylinder, thumbturn and joint. Absent, the
     * door has no deadbolt and nothing is built for it.
     */
    deadbolt?: IDeadbolt;
  }

  /** A hinged leaf with a lever, the default hardware. */
  export interface ILeverParams extends IHingedSharedParams {
    /** A hinged door; hinged when absent. */
    kind?: "hinged";

    /** Lever hardware; the default when absent. */
    hardware?: "lever";
  }

  /** A hinged leaf with a knob, which has no lever style. */
  export interface IKnobParams extends IHingedSharedParams {
    /** A hinged door; hinged when absent. */
    kind?: "hinged";

    /** Knob hardware. */
    hardware: "knob";
    /** Knob diameter in metres. */
    grip: number;
    /** Centre offset from the face in metres. */
    projection: number;
    /** Turn required to retract the latch in degrees. */
    latchTurn: number;

    /** A knob has no lever style. */
    lever?: never;
  }

  /** A hinged leaf with a push plate and pull bar, which has no latch. */
  export interface IPlateParams extends IHingedSharedParams {
    /** A hinged door; hinged when absent. */
    kind?: "hinged";

    /** Push plate and pull bar hardware. */
    hardware: "plate";
    /** Pull and push plate centre from the leaf edge, metres. */
    backset: number;

    /** A plate has no latch, so no backset. */
    latchBackset?: never;

    /** A plate has no lever style. */
    lever?: never;
  }

  /** A sliding leaf with integral pull bars and no hinged hardware. */
  export interface ISlidingParams extends ISharedParams {
    /** A sliding door. */
    kind: "sliding";

    /** A sliding leaf has no hinged hardware. */
    hardware?: never;

    /** A sliding leaf has no lever style. */
    lever?: never;

    /** A sliding leaf has no deadbolt. */
    deadbolt?: never;
  }

  /** The band of each free dimension, by hardware, and for a sliding door. */
  export const BANDS: Readonly<
    Record<
      Hardware | "sliding",
      Readonly<Partial<Record<Dimension, IAutoMovieModelBand>>>
    >
  > = DOOR_BANDS;

  /**
   * The parameters every leaf shares: its nominal sizes, and an override for
   * any other dimension in that dimension's unit. An override out of its band
   * is refused, and each dimension left out is drawn from the seed.
   */
  interface ISharedParams extends Partial<
    Record<Exclude<Dimension, "width" | "height" | "thickness">, number>
  > {
    /**
     * The leaf's nominal width, which sets its width; drawn from the seed when
     * absent.
     */
    nominalWidth?: Width;

    /**
     * The leaf's nominal height, which sets its height; drawn from the seed
     * when absent.
     */
    nominalHeight?: Height;

    /**
     * The leaf's nominal thickness, which sets its `thickness`; drawn from the
     * seed when absent.
     */
    nominalThickness?: Thickness;

    /**
     * A lever's or knob's backset, or a sliding door's pull's, the same lock's;
     * drawn from the seed when absent.
     */
    latchBackset?: Backset;

    /** A lever's style; drawn from the seed when absent. */
    lever?: Lever;

    /** Which door; hinged when absent. */
    kind?: Kind;

    /**
     * The side the hinges are on, or a sliding leaf runs toward, as seen by
     * someone on the `+Z` side facing the door: `left` is `-X`. Right when
     * absent.
     */
    hinge?: "left" | "right";

    /**
     * A hinged door's hardware; a lever when absent. A sliding door has a pull
     * bar on each face and refuses this parameter.
     */
    hardware?: Hardware;

    /** The model's id, unique in a scene; `door` when absent. */
    id?: string;
  }
}
