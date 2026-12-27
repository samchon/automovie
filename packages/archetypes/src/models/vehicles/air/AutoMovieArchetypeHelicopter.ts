import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { HELICOPTER_BANDS } from "../../../internal/helicopter-geometry/HELICOPTER_BANDS";
import { HELICOPTER_BUILD } from "../../../internal/helicopter-geometry/HELICOPTER_BUILD";
import { HELICOPTER_COLORS } from "../../../internal/helicopter-geometry/HELICOPTER_COLORS";
import { HELICOPTER_UNITS } from "../../../internal/helicopter-geometry/HELICOPTER_UNITS";
import { createHelicopter } from "../../../internal/helicopter-geometry/createHelicopter";
import { declareHelicopterPart } from "../../../internal/part-templates/air/declareHelicopterPart";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Constructs a light helicopter with one main and one tail rotor. */
export namespace AutoMovieArchetypeHelicopter {
  /**
   * A Robinson R44 II-class light helicopter standing on its skids, `+Y` up
   * along its mast and its nose toward `+Z`. The origin is on the ground under
   * the mast.
   *
   * The length, hull width, height and both rotors' diameters are the type's
   * certificate data unless `sizes` says that they are the author's own. Four
   * people sit in two rows in a hollow cabin with a door beside each seat,
   * behind a nose that is glass above the waist. The solid engine bay behind it
   * narrows to the tailboom.
   *
   * The mast rises from the roof to the main rotor's hub at the top of the
   * height. One gearbox drives both rotors, so the tail rotor follows the main
   * one. The collective levers turn the main rotor's blades to the air and the
   * pedals the tail rotor's.
   *
   * @param params The source, airframe measurements and optional fixed dimensions.
   * @param seed The compiler needs a seed for any unfixed range.
   * @returns The model declaration with its joints and contact frames.
   */
  export function create(
    params: AutoMovieArchetypeHelicopter.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeHelicopter.Affordance,
    AutoMovieArchetypeHelicopter.Dimension
  > {
    return createHelicopter(params, seed);
  }

  /** A side of the helicopter, seen by who sits in it: `left` is `+X`. */
  export type Side = "left" | "right";

  /** A row of seats. */
  export type Row = "Front" | "Rear";

  /**
   * The affordance ids.
   *
   * - `mainRotor`: the crank at the main rotor's hub, its `+Y` the body's,
   *   turning continuously with the hub and the blades.
   * - `tailRotor`: the crank at the tail rotor's hub, its `+Y` the body's `+X`.
   *   It follows `mainRotor` by the gearing.
   * - `mainBlade0`, `tailBlade0` and on: the turn of one blade about its length.
   *   The main rotor's follow the collective levers and the tail rotor's the
   *   pedals.
   * - `leftFrontDoor` and the rest: a door's hinge at its front edge; a positive
   *   turn opens it. `leftFrontDoorGrip` is outside it, `leftFrontDoorPull`
   *   inside and `leftFrontSillEdge` the edge a person climbs over. A shut door is
   *   held until its channel `leftFrontDoorRelease`, a pull of either handle, is
   *   above 0.
   * - `leftFrontSeat` and the rest: the four seats, facing `+Z`. The pilot's is
   *   the right one in front.
   * - `rightCollective`, `leftCollective`: the levers on the left of the front
   *   seats; a positive turn raises them. The left one follows. Their ends are
   *   `rightCollectiveGrip` and `leftCollectiveGrip`.
   * - `cyclicPitch`, `cyclicRoll`: the stick between the front seats; a positive
   *   turn pushes it ahead, or its bar to the left. `leftCyclicGrip` and
   *   `rightCyclicGrip` hang from the ends of the bar.
   * - `leftPedal`, `rightPedal`: the slides of both front seats' left and right
   *   pedals; a positive travel pushes the left pedal ahead and the right one
   *   comes back. The left one leads. `leftSeatLeftPedal` and the rest are the
   *   faces a foot meets.
   */
  export type Affordance =
    | "mainRotor"
    | "tailRotor"
    | `mainBlade${number}`
    | `tailBlade${number}`
    | `${Side}${Row}${"Door" | "DoorGrip" | "DoorPull" | "SillEdge" | "Seat"}`
    | `${Side}${"Collective" | "CollectiveGrip" | "CyclicGrip"}`
    | `${Side}${"Pedal" | "SeatLeftPedal" | "SeatRightPedal"}`
    | "cyclicPitch"
    | "cyclicRoll";

  /**
   * Metres: the main rotor's tip ahead to the tail rotor's tip behind, the
   * hull's width, the ground to the hub's top and both rotors' diameters; the
   * mass, kilograms.
   */
  export type DrawnDimension = "length" | "width" | "height" | "rotor" | "tailRotor" | "mass";

  /**
   * Measurements in metres except for ratios. Nose, shoulder setback, cabin
   * back, skid setback and fin half-height use overall length. Floor, roof
   * and boom heights use overall height. Chin and nose top use cabin height
   * above the floor. Nose and boom half-widths use hull half-width, taper
   * uses boom half-width and skid tread uses hull width.
   */
  export type FormDimension =
    | "noseAheadRatio"
    | "shoulderBehindRatio"
    | "cabinBackRatio"
    | "skidAheadRatio"
    | "finRatio"
    | "floorRatio"
    | "roofRatio"
    | "boomRatio"
    | "chinRatio"
    | "noseTopRatio"
    | "noseHalfRatio"
    | "boomHalfRatio"
    | "boomTaperRatio"
    | "treadRatio"
    | "hubRadius"
    | "mastRadius"
    | "skidRadius"
    | "mainChord"
    | "tailChord"
    | "bladeThickness"
    | "tailHubOffset"
    | "finThickness";

  /** The complete set of airframe and operating dimensions. */
  export type Dimension = DrawnDimension | FormDimension;

  /** The model id and any fixed dimensions. */
  export interface IParams
    extends
      Partial<Record<DrawnDimension, number>>,
      Record<FormDimension, number>,
      AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** The scene model id, which defaults to helicopter. */
    id?: string;

    /**
     * Whether length, width, height, both rotors and mass are the Robinson R44
     * II's or a specimen's of the author's own, who then states every one; the
     * Robinson's when absent.
     */
    sizes?: "published" | "specimen";

    /** What the helicopter is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What a helicopter is made to, metres unless stated. */
  export interface IBuild {
    /**
     * The main rotor: how many blades it has and the degrees that the collective
     * lever turns them by from one end to the other.
     */
    mainRotor: {
      blades: number;
      pitch: number;
    };

    /**
     * The tail rotor: how many blades it has, the degrees that the left and the
     * right pedal turn them by, how often it turns while the main rotor turns
     * once, and the radius of its shaft.
     */
    tailRotor: {
      blades: number;
      left: number;
      right: number;
      gearing: number;
      shaft: number;
    };

    /** The thickness of a blade's trailing edge. */
    trailing: number;

    /** A blade's thickest place behind its leading edge, as a share of its chord. */
    thickest: number;

    /** How far the engine's bay reaches behind the cabin. */
    engine: number;

    /** The thickness of the cabin's and the boom's shell and of the doors. */
    skin: number;

    /** The thickness of the panes. */
    glass: number;

    /** Share of the cabin's height below the panes. */
    waist: number;

    /** How far the rear cross tube stands ahead of the skids' rear ends, in skid radii. */
    crossTube: number;

    /**
     * The doors: the front one's hinge behind the windshield's foot, both widths,
     * the post between them, the shell left below and above, the free room round
     * a door, its frame round the pane and the degrees it opens.
     */
    door: {
      ahead: number;
      front: number;
      post: number;
      rear: number;
      sill: number;
      header: number;
      play: number;
      rail: number;
      swing: number;
    };

    /**
     * A door's handle: how far it stands off, its height and length, and its
     * middle below the pane and in from the door's rear edge.
     */
    handle: {
      proud: number;
      height: number;
      length: number;
      below: number;
      inset: number;
    };

    /**
     * A seat: its middle from the cabin's, its width, depth and height over the
     * floor, its cushion's thickness, the side of its square base, its back's
     * height over the cushion and thickness, and the front edge of a front and of
     * a rear seat behind the hinge of its door.
     */
    seat: {
      across: number;
      width: number;
      depth: number;
      height: number;
      cushion: number;
      base: number;
      back: number;
      backThickness: number;
      frontBehind: number;
      rearBehind: number;
    };

    /**
     * The cyclic: its foot ahead of the front seats, its height over the floor,
     * half its bar's length, the radius of its tubes, its grips' length and the
     * degrees it turns either way, ahead and aside.
     */
    cyclic: {
      ahead: number;
      height: number;
      reach: number;
      radius: number;
      grip: number;
      pitch: number;
      roll: number;
    };

    /**
     * A collective lever: its middle beside the seat, its hinge over the floor
     * and behind the seat's front edge, its length with its grip, the grip's
     * length and radius, the radius of the rod, and the degrees it rises.
     */
    collective: {
      beside: number;
      height: number;
      behind: number;
      length: number;
      grip: number;
      radius: number;
      rod: number;
      raise: number;
    };

    /**
     * The pedals: how far ahead of the seat, how high over the floor and how far
     * apart a pair stands, a pedal's width, height and thickness, and how far the
     * left one goes ahead.
     */
    pedals: {
      ahead: number;
      height: number;
      apart: number;
      width: number;
      tall: number;
      thickness: number;
      travel: number;
    };

    /**
     * The console: how far ahead of the seats it stands, its width, height and
     * depth, and its foot over the cabin's floor, which rises toward the nose.
     */
    console: {
      ahead: number;
      width: number;
      height: number;
      depth: number;
      base: number;
    };
  }

  /** The build a helicopter takes where the author states none. */
  export const BUILD: Readonly<IBuild> = HELICOPTER_BUILD;

  /**
   * The parts that have a color of their own:
   *
   * - `body`: the shell.
   * - `trim`: the skids, the mast, the hub, the handles and the seat bases.
   * - `blades`: those of both rotors.
   * - `glass`: the panes.
   * - `controls`: the console and what the pilot moves.
   * - `seats`: their own.
   */
  export type Colored =
    | "body"
    | "trim"
    | "blades"
    | "glass"
    | "seats"
    | "controls";

  /** The authored colors of a helicopter whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = HELICOPTER_COLORS;

  /** Units of the dimensions. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    HELICOPTER_UNITS;

  /** The R44 II's dimensions and mass band, with their sources. */
  export const BANDS: Readonly<Record<DrawnDimension, IAutoMovieModelBand | IAutoMovieModelValue>> =
    HELICOPTER_BANDS;

  /** Reference airframe proportions and measurements. */
  export const REFERENCE = {
    noseAheadRatio: 0.16,
    shoulderBehindRatio: 0.07,
    cabinBackRatio: 0.06,
    skidAheadRatio: 0.03,
    finRatio: 0.05,
    floorRatio: 0.15,
    roofRatio: 0.64,
    boomRatio: 0.42,
    chinRatio: 0.15,
    noseTopRatio: 0.6,
    noseHalfRatio: 0.4,
    boomHalfRatio: 0.25,
    boomTaperRatio: 0.4,
    treadRatio: 1.7,
    hubRadius: 0.15,
    mastRadius: 0.07,
    skidRadius: 0.04,
    mainChord: 0.254,
    tailChord: 0.1,
    bladeThickness: 0.03,
    tailHubOffset: 0.12,
    finThickness: 0.05,
  } as const;

  /**
   * What a helicopter part is made to. A size left open is drawn from {@link BANDS} by the seed
   * of the use, or takes the middle of its range.
   */
  export interface IPartParams {
    /** The main rotor's tip ahead to the tail rotor's tip behind in metres. */
    readonly length?: IAutoMovieModelDeclaration.IBind<number, string>;

    /** Width of the hull in metres. */
    readonly width?: IAutoMovieModelDeclaration.IBind<number, string>;

    /** Ground to the hub's top in metres. */
    readonly height?: IAutoMovieModelDeclaration.IBind<number, string>;

    /** Diameter of the main rotor in metres. */
    readonly rotor?: IAutoMovieModelDeclaration.IBind<number, string>;

    /** Diameter of the tail rotor in metres. */
    readonly tailRotor?: IAutoMovieModelDeclaration.IBind<number, string>;

    /** Mass in kilograms, the middle of its published range when absent. */
    readonly mass?: number;

    /** What differs from {@link REFERENCE}. */
    readonly form?: Readonly<Partial<Record<FormDimension, number>>>;

    /** What differs from {@link BUILD}. */
    readonly build?: Readonly<Partial<IBuild>>;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare the helicopter as a part whose controls, ports and sites carry the names of
   * {@link Affordance}. Its `base` port is on the ground under the mast.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareHelicopterPart(params);
  }
}
