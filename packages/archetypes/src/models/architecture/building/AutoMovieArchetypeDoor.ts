import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import type { IDeclareDoorPartParams } from "../../../internal/architecture-parts/IDeclareDoorPartParams";
import { declareDoorPart } from "../../../internal/architecture-parts/declareDoorPart";

import { CREATE_DOOR_MEASURES_HARDWARE } from "../../../internal/building-openings/CREATE_DOOR_MEASURES_HARDWARE";
import { CREATE_DOOR_MEASURES_KINDS } from "../../../internal/building-openings/CREATE_DOOR_MEASURES_KINDS";
import { CREATE_DOOR_MEASURES_PLATE } from "../../../internal/building-openings/CREATE_DOOR_MEASURES_PLATE";
import { CREATE_DOOR_MEASURES_PLATE_HEIGHT } from "../../../internal/building-openings/CREATE_DOOR_MEASURES_PLATE_HEIGHT";
import { CREATE_DOOR_MEASURES_PULL } from "../../../internal/building-openings/CREATE_DOOR_MEASURES_PULL";
import { CREATE_DOOR_MEASURES_PULL_HEIGHT } from "../../../internal/building-openings/CREATE_DOOR_MEASURES_PULL_HEIGHT";
import type { CreateDoorMeasuresHardware } from "../../../internal/building-openings/CreateDoorMeasuresHardware";
import type { CreateDoorMeasuresKind } from "../../../internal/building-openings/CreateDoorMeasuresKind";
import { DOOR_BANDS } from "../../../internal/building-openings/DOOR_BANDS";
import { DOOR_BUILD } from "../../../internal/building-openings/DOOR_BUILD";
import { DOOR_COLORS } from "../../../internal/building-openings/DOOR_COLORS";
import type { DOOR_SIZES } from "../../../internal/building-openings/DOOR_SIZES";
import { DOOR_UNITS } from "../../../internal/building-openings/DOOR_UNITS";
import type { DoorDrawDimension } from "../../../internal/building-openings/DoorDrawDimension";
import type { ICreateDoorMeasuresPlate } from "../../../internal/building-openings/ICreateDoorMeasuresPlate";
import type { ICreateDoorMeasuresPull } from "../../../internal/building-openings/ICreateDoorMeasuresPull";
import { createDoorArchetype } from "../../../internal/building-openings/createDoorArchetype";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Creates framed doors with articulated leaves and named hand contacts. */
export namespace AutoMovieArchetypeDoor {
  /**
   * Creates a framed door with a moving leaf and matching hand contacts.
   * Use `detail: "high"` for raised panels, eased jambs and turned hardware.
   *
   * The author states the kind and the hinge side, and a hinged leaf's
   * hardware. Kind `sliding` produces a translating leaf with a pull bar on each face.
   *
   * The door stands in the `XY` plane with its threshold's middle at the
   * origin. A hinged leaf opens toward `+Z`, the side it is pulled from, about
   * the `hinge` on the side `hinge` names as seen from there; a sliding leaf
   * runs toward that side. The leaf, its hardware and the hardware's
   * affordances all move with the articulation, so a hand on the handle follows
   * the leaf's arc. The two levers or knobs share one spindle, the `latch`, a
   * hinge on the leaf: its travel presses both levers down or
   * turns both knobs and draws the latch's bolt out of the jamb. A shut leaf
   * opens only once that bolt is drawn, and stays shut while a deadbolt is out.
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
   * A ram's blow, measured on a softwood frame without reinforcement; no source
   * for a kick was read.
   */
  export const BREAKING: number = DOOR_BUILD.breaking;

  /** Chooses rotation about a hinge or translation along the frame. */
  export type Kind = CreateDoorMeasuresKind;
  /** Lists the leaf motions accepted by the factory. */
  export const KINDS: readonly Kind[] = CREATE_DOOR_MEASURES_KINDS;
  /** Chooses a lever, knob, or push plate and pull bar for a hinged leaf. */
  export type Hardware = CreateDoorMeasuresHardware;
  /** Lists the hardware choices accepted for a hinged leaf. */
  export const HARDWARE: readonly Hardware[] = CREATE_DOOR_MEASURES_HARDWARE;
  /** Pull bar centre of a push plate door above the threshold, in metres. */
  export const PULL_HEIGHT: number = CREATE_DOOR_MEASURES_PULL_HEIGHT;
  /** Push plate centre above the threshold, in metres. */
  export const PLATE_HEIGHT: number = CREATE_DOOR_MEASURES_PLATE_HEIGHT;
  /** Model push plate width and height, in metres. */
  export const PLATE: Readonly<ICreateDoorMeasuresPlate> =
    CREATE_DOOR_MEASURES_PLATE;
  /** The pull bar's length and clearance from the leaf, an estimated shape, metres. */
  export const PULL: Readonly<ICreateDoorMeasuresPull> =
    CREATE_DOOR_MEASURES_PULL;

  /**
   * The affordance ids:
   *
   * - `hinge`: a hinged leaf's axis; its travel swings the leaf toward `+Z`.
   * - `slide`: a sliding leaf's run toward the side `hinge` names, out between the
   *   two halves of the jamb on that side.
   * - `aperture`: the clear opening, passed through along `+Z` or against it.
   * - `pull`: what a hand takes on the `+Z` face: the lever's arm, the knob, or
   *   the pull bar.
   * - `push`: what a hand takes on the `-Z` face: the lever's arm, the knob, the
   *   push plate of a hinged plate door, or a sliding door's pull bar.
   * - `latch`: the spindle that joins the two levers or knobs, a hinge
   *   on the face its axis points out of; its travel presses both
   *   levers down or turns both knobs, and `pull` and `push` ride it.
   * - `latchBolt`: the latch's bolt, a slider along the leaf that goes in by its
   *   whole throw as `latch` turns to its stop. A shut leaf is held until
   *   `latch` has gone past the build's `release`.
   * - `keyhole`: the optional deadbolt's lock cylinder socket on the `+Z` face,
   *   its `+Y` out along the insertion and turn axis; exists with a deadbolt.
   * - `deadboltThumbturn`: the optional deadbolt's thumbturn on the `-Z` face, a
   *   hinge whose `+Y` points out of the interior face; exists
   *   with a deadbolt.
   * - `deadbolt`: the deadbolt itself, a slider along the leaf that comes out into
   *   the jamb by its whole throw as `deadboltThumbturn` turns to its stop. It
   *   holds a shut leaf from the build's `holds` on.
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
    | "deadbolt"
    | "latchBolt"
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
   * - `swing`: the widest opening, degrees: 90 where none is stated.
   * - `force`: the push at the hand that just opens the leaf, newtons. Friction in
   *   the slide resists it, and in the hinge its moment about the pin.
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
  export type Width = keyof typeof DOOR_SIZES.width;

  /** The leaf's nominal heights, ANSI/SDI A250.8's. */
  export type Height = keyof typeof DOOR_SIZES.height;

  /** The leaf's thicknesses, ANSI/SDI A250.8's. */
  export type Thickness = keyof typeof DOOR_SIZES.thickness;

  /** A cylindrical lock's backsets, the Schlage ND's. */
  export type Backset = keyof typeof DOOR_SIZES.backset;

  /** The Schlage ND lever styles read, each with its own length and projection. */
  export type Lever = keyof typeof DOOR_SIZES.lever;

  /**
   * The parameters: the kind, the hinge side, the hardware, the picked sizes
   * and style, and any remaining free dimension the author states.
   */
  export type IParams = (IHingedParams | ISlidingParams) & { readonly location?: IAutoMovieCompilerLocation };

  /** What a door is made to, metres unless stated. */
  export interface IBuild {
    /** The width of a jamb's face and the height of the head's. */
    jamb: number;

    /** The depth of the frame through the wall. */
    frame: number;

    /** How much of an opened sliding leaf stays in the frame. */
    rest: number;

    /** The radius of a lever's arm and of a pull bar. */
    bar: number;

    /** The push plate: its size, its middle above the floor, its thickness. */
    plate: {
      width: number;
      height: number;
      y: number;
      thickness: number;
    };

    /** The pull bar: its length, its gap to the leaf, its middle's height. */
    pull: {
      length: number;
      clearance: number;
      y: number;
    };

    /**
     * The latch's bolt: how far it stands out, its height and thickness, and the
     * share of the latch's turn past which it lets the leaf go.
     */
    latchBolt: {
      throw: number;
      height: number;
      thickness: number;
      release: number;
    };

    /** The deadbolt's bolt and small parts. */
    deadbolt: IDeadboltBuild;

    /** What stays free round a bolt or a sliding leaf in the jamb. */
    strike: number;

    /** The energy of a blow that breaks a hinged leaf out, joules. */
    breaking: number;
  }

  /** The make of a deadbolt, metres unless stated. */
  export interface IDeadboltBuild {
    /** How far the bolt comes out. */
    throw: number;

    /** How far the end of the drawn bolt lies behind the leaf's edge. */
    sunk: number;

    /** The share of the thumbturn's turn from which the bolt holds the leaf. */
    holds: number;

    /** The bolt's diameter. */
    diameter: number;

    /** How far the thumbturn's rose stands off the leaf. */
    rose: number;

    /** The height of the thumbturn's bar, across its length. */
    thumbturnHeight: number;

    /** The depth of the thumbturn's bar off its rose. */
    thumbturnDepth: number;

    /** The keyway's width, a share of the cylinder's diameter. */
    keywayWidth: number;

    /** The keyway's height, a share of the cylinder's diameter. */
    keywayHeight: number;

    /** The depth of the dark block that marks the keyway. */
    keywayDepth: number;
  }

  /** The build a door takes where the author states none. */
  export const BUILD: Readonly<IBuild> = DOOR_BUILD;

  /**
   * What of a door has a color of its own:
   *
   * - `leaf`: the leaf.
   * - `frame`: the frame.
   * - `metal`: the handles, hinges and plates.
   * - `bolt`: the deadbolt.
   * - `keyway`: the deadbolt's keyway.
   */
  export type Colored = "leaf" | "frame" | "metal" | "bolt" | "keyway";

  /** The colors where the author states none; all of them are authored. */
  export const COLORS: Readonly<Record<Colored, string>> = DOOR_COLORS;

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

  /** A hinged leaf with a lever. */
  export interface ILeverParams extends IHingedSharedParams {
    /** Lever hardware. */
    hardware: "lever";
  }

  /** A hinged leaf with a knob, which has no lever style. */
  export interface IKnobParams extends IHingedSharedParams {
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

    /** A sliding leaf has a pull bar on each face and no hinged hardware. */
    hardware?: never;

    /** A sliding leaf has no lever style. */
    lever?: never;

    /** A sliding leaf has no deadbolt. */
    deadbolt?: never;
  }

  /** The parameters of a hinged leaf, which may carry a deadbolt. */
  interface IHingedSharedParams extends ISharedParams {
    /** A hinged door, as when absent. */
    kind?: "hinged";

    /**
     * An optional deadbolt with its cylinder, thumbturn and joint. Absent, the
     * door has no deadbolt and nothing is built for it.
     */
    deadbolt?: IDeadbolt;
  }

  /**
   * One side and one kind of hardware for display: a lever door whose hinges
   * are on the right. A sliding door reads only the side.
   */
  export const REFERENCE: Readonly<Pick<ILeverParams, "hinge" | "hardware">> = {
    hinge: "right",
    hardware: "lever",
  };

  /** The band of each free dimension, by hardware, and for a sliding door. */
  export const BANDS: Readonly<
    Record<
      Hardware | "sliding",
      Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>>
    >
  > = DOOR_BANDS;

  /**
   * The parameters every leaf shares: its nominal sizes or its own, and an
   * override for any other dimension in that dimension's unit. Each dimension left
   * out is drawn from its published range, which binds no override: the ADA
   * Standards' 22.2 N for an interior door (404.2.9) is one such figure.
   */
  interface ISharedParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<Dimension, number>> {
    /** What the door is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /**
     * The leaf's nominal width, which sets its width; drawn from the seed when
     * absent. A leaf of another size states `width`, `height` or `thickness` in
     * place of the nominal one, and a lever or a lock of another make its `grip`
     * and `projection` or its `backset`.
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

    /**
     * The side the hinges are on, or a sliding leaf runs toward, as seen by
     * someone on the `+Z` side facing the door: `left` is `-X`.
     */
    hinge: "left" | "right";

    /** The model's id, unique in a scene; `door` when absent. */
    id?: string;
  }

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** Parameters for declaring a framed hinged or sliding door as a reusable part. */
  export type IPartParams = IDeclareDoorPartParams;

  /**
   * Declare a framed hinged or sliding door as a composable part with coupled
   * latch/deadbolt mechanisms and hand contact sites. Pass `detail: "high"` on
   * `AutoMovieArchetypePart.use(...)` for raised panels and turned hardware.
   */
  export function part(
    params: IPartParams = {},
  ): IAutoMoviePartAssembly {
    return declareDoorPart(params);
  }
}
