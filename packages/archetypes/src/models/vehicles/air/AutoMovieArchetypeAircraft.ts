import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareAircraftPart } from "../../../internal/part-templates/air/declareAircraftPart";
import { AIRCRAFT_BANDS } from "../../../internal/aircraft-geometry/AIRCRAFT_BANDS";
import { AIRCRAFT_BUILD } from "../../../internal/aircraft-geometry/AIRCRAFT_BUILD";
import { AIRCRAFT_COLORS } from "../../../internal/aircraft-geometry/AIRCRAFT_COLORS";
import { AIRCRAFT_UNITS } from "../../../internal/aircraft-geometry/AIRCRAFT_UNITS";
import { createAircraft } from "../../../internal/aircraft-geometry/createAircraft";
import type { AutoMovieArchetypeDetail } from "../../core/AutoMovieArchetypeDetail";

/** Constructs a high-wing light aircraft that the fixed-wing laws fly. */
export namespace AutoMovieArchetypeAircraft {
  /**
   * A Cessna 172S-class high-wing single-engine aircraft standing on its
   * tricycle gear, `+Y` up and its nose toward `+Z`. The origin
   * is on the ground midway
   * between the main wheels, under their axle, so a takeoff's rotation pivots
   * the body on its main wheels.
   *
   * The length, span and height are the type's; the propeller's diameter and
   * ground clearance, the wheelbase and the wing's area are its POH's. The
   * cowling and the tailcone are solid, and between them two people sit side by
   * side in a cabin with a door on either side, under a wing with a strut below
   * each half. The controls inside move what they move on the real one: a yoke
   * the elevator and the ailerons, the pedals the rudder and the nose wheel, a
   * lever the flaps. A throttle slides by itself, since the propeller's speed is
   * the motion's.
   *
   * @param params The source, airframe measurements and optional fixed dimensions.
   * @param seed The compiler needs a seed for any unfixed range.
   * @returns The model declaration with its joints and contact frames.
   */
  export function create(
    params: AutoMovieArchetypeAircraft.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeAircraft.Affordance,
    AutoMovieArchetypeAircraft.Dimension
  > {
    return createAircraft(params, seed);
  }

  /** A side of the aircraft, seen by who sits in it: `left` is `+X`. */
  export type Side = "left" | "right";

  /**
   * The affordance ids.
   *
   * - `propeller`: the propeller's crank at its hub, its `+Y` along the body's
   *   `+Z`, turning continuously with the spinner and both blades.
   * - `leftDoor`, `rightDoor`: a door's hinge at its front edge; a positive turn
   *   opens it. `leftDoorGrip` is outside it, `leftDoorPull` inside and
   *   `leftSillEdge` the edge a person climbs over. A shut door is held until its
   *   channel `leftDoorRelease`, a pull of either handle, is above 0.
   * - `leftSeat`, `rightSeat`: the two seats, facing `+Z`.
   * - `leftColumn`, `rightColumn`: a yoke's slide; a positive travel pulls it
   *   back and raises the `elevator`'s trailing edge. The right one follows.
   * - `leftYoke`, `rightYoke`: a yoke's turn; a positive one turns it to the left
   *   and raises the `leftAileron` as it lowers the `rightAileron`. The right one
   *   follows. `leftYokeLeftGrip` and the rest are its two horns.
   * - `leftPedal`, `rightPedal`: the slides of both seats' left and right pedals; a
   *   positive travel pushes the pedal ahead and the other one comes back. The
   *   left one leads and swings the `rudder` and the nose wheel's `noseSteer` to
   *   the left. `leftSeatLeftPedal` and the rest are the faces a foot meets.
   * - `flapLever`: a lever whose positive turn lowers it and the `leftFlap` and
   *   `rightFlap`; `flapKnob` is its end.
   * - `throttle`: a knob pushed in by a positive travel; `throttleKnob` is its end.
   * - `leftWheel`, `rightWheel`, `noseWheel`: the wheels' axles.
   */
  export type Affordance =
    | "propeller"
    | `${Side}${"Door" | "DoorGrip" | "DoorPull" | "SillEdge" | "Seat"}`
    | `${Side}${"Column" | "Yoke" | "YokeLeftGrip" | "YokeRightGrip"}`
    | `${Side}${"Pedal" | "SeatLeftPedal" | "SeatRightPedal"}`
    | `${Side}${"Flap" | "Aileron" | "Wheel"}`
    | "elevator"
    | "rudder"
    | "flapLever"
    | "flapKnob"
    | "throttle"
    | "throttleKnob"
    | "noseSteer"
    | "noseWheel";

  /**
   * Spinner to tail, wingtip to wingtip and ground to the fin's top, metres,
   * wing area in square metres and mass in kilograms.
   */
  export type DrawnDimension = "length" | "span" | "height" | "mass" | "wingArea";

  /**
   * Measurements in metres except for ratios. Spinner, firewall, wing lead,
   * tailplane span and chord and fin chords use overall length. Floor, roof
   * and tail heights use overall height. Fuselage width and track use span.
   * Tail and cowl half-widths use cabin half-width. Wing and tailplane
   * thicknesses use their chords. Strut root, chord and reach use cabin
   * height, wing chord from the leading edge and half-span respectively.
   */
  export type FormDimension =
    | "spinnerAheadRatio"
    | "firewallAheadRatio"
    | "wingLeadAheadRatio"
    | "fuselageBottomRatio"
    | "roofRatio"
    | "tailBottomRatio"
    | "tailTopRatio"
    | "fuselageWidthRatio"
    | "tailHalfWidthRatio"
    | "cowlHalfWidthRatio"
    | "cowlHalfHeight"
    | "wingThicknessRatio"
    | "strutChordRatio"
    | "strutRootRatio"
    | "strutReachRatio"
    | "strutRadius"
    | "tailplaneSpanRatio"
    | "tailplaneChordRatio"
    | "tailplaneThicknessRatio"
    | "finRootRatio"
    | "finTipRatio"
    | "finThickness"
    | "trackRatio"
    | "mainTyreRadius"
    | "noseTyreRadius"
    | "tyreWidth"
    | "gearLegRadius"
    | "spinnerRadius"
    | "bladeChord"
    | "bladeThickness";

  /** The complete set of airframe and operating dimensions. */
  export type Dimension = DrawnDimension | FormDimension | "chord";

  /** The model id and any fixed dimensions. */
  export interface IParams
    extends
      AutoMovieArchetypeDetail.IOptions,
      Partial<Record<DrawnDimension, number>>,
      Record<FormDimension, number> {
    /** Where the production declares this model. */
    location?: IAutoMovieCompilerLocation;

    /** The scene model id, which defaults to aircraft. */
    id?: string;

    /**
     * Whether length, span, height, wing area and mass are the Cessna 172S's or a
     * specimen's of the author's own, who then states every one; the Cessna's
     * when absent.
     */
    sizes?: "published" | "specimen";

    /** What the aircraft is made to, over {@link BUILD}. */
    build?: Partial<IBuild>;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What an aircraft is made to, metres unless stated. */
  export interface IBuild {
    /** The propeller's diameter and its lowest tip above the ground. */
    propeller: {
      diameter: number;
      clearance: number;
    };

    /** From the main axle to the nose wheel's. */
    wheelbase: number;

    /** Degrees the pedals steer the nose wheel either way. */
    steer: number;

    /** The thickness of the cabin's shell and doors. */
    skin: number;

    /**
     * A door: its front edge behind the wing's strut, its width, the shell left
     * below and above it, the share of its height that is window, and the
     * degrees it opens.
     */
    door: {
      behindStrut: number;
      width: number;
      sill: number;
      header: number;
      window: number;
      swing: number;
    };

    /**
     * A seat: its middle from the cabin's, its width, depth and height over the
     * floor, its back's height over that, and its front edge behind the door's.
     */
    seat: {
      across: number;
      width: number;
      depth: number;
      height: number;
      back: number;
      behind: number;
    };

    /** The panel ahead of the door's front edge, and its height. */
    panel: {
      ahead: number;
      height: number;
    };

    /**
     * A yoke: its height over the floor, its width, how far it is pulled and
     * pushed, and the degrees it turns either way.
     */
    yoke: {
      height: number;
      width: number;
      pull: number;
      push: number;
      turn: number;
    };

    /**
     * The pedals ahead of the door's front edge, how far apart a pair stands, and
     * how far one goes either way.
     */
    pedals: {
      ahead: number;
      apart: number;
      travel: number;
    };

    /** The moving surfaces. */
    surfaces: {
      /** What stays free round each. */
      gap: number;

      /** The flaps, which turn down. */
      flap: ISurface & { turn: number };

      /** The ailerons, which turn either way. */
      aileron: ISurface & { turn: number };

      /** The two halves of the elevator. */
      elevator: ISurface & { up: number; down: number };

      /**
       * The rudder's chord as a share of the fin's tip, and the degrees it turns
       * either way.
       */
      rudder: {
        chord: number;
        turn: number;
      };
    };

    /** Thickness of a moving surface's trailing edge. */
    edge: number;

    /** The small parts of the cabin. */
    fittings: IFittings;
  }

  /** The small parts of a cabin, metres unless stated. */
  export interface IFittings {
    /** What stays free round a door and the width of its frame round the window. */
    leaf: { play: number; rail: number };

    /** Thickness of the windshield and of a door's window. */
    glass: { windshield: number; window: number };

    /**
     * The handle outside a door and the pull inside it: how far it stands off,
     * its height and length, its middle below the window and ahead of the
     * door's rear edge.
     */
    handle: {
      proud: number;
      height: number;
      length: number;
      below: number;
      ahead: number;
    };

    /** The thickness of a seat's cushion and of its back, and the base under it. */
    seat: {
      cushion: number;
      back: number;
      base: { width: number; depth: number };
    };

    /**
     * A yoke: the diameters of its column and its bar, its upright grips with
     * what they reach below and above the bar, what stays free before the panel
     * when it is pushed home, and what of the column stays behind the panel when
     * it is drawn out.
     */
    yoke: {
      column: number;
      bar: number;
      grip: { diameter: number; below: number; above: number };
      clear: number;
      spare: number;
    };

    /** A pedal's face and its thickness. */
    pedal: { width: number; height: number; thickness: number };

    /** Thickness of the panel and of the shield over it. */
    panel: { thickness: number; shield: number };

    /**
     * The throttle and the flap lever: the diameters of a knob and its stem, how
     * far it reaches out of the panel, its place from the panel's middle and
     * below its top, how far the throttle goes in and the degrees the flap lever
     * turns.
     */
    knob: {
      diameter: number;
      stem: number;
      reach: number;
      across: number;
      below: number;
      push: number;
      turn: number;
    };
  }

  /**
   * A surface let into a trailing edge: its inner and outer end as shares of the
   * half span and its chord as a share of the whole.
   */
  export interface ISurface {
    from: number;
    to: number;
    chord: number;
  }

  /** The build an aircraft takes where the author states none. */
  export const BUILD: Readonly<IBuild> = AIRCRAFT_BUILD;

  /**
   * The parts that have a color of their own:
   *
   * - `body`: the skin.
   * - `struts`: the wing's struts and the gear legs.
   * - `blades`, `spinner`: the propeller.
   * - `glass`: the windshield and the windows.
   * - `trim`: the door handles and the seat bases.
   * - `controls`: the panel and what the pilot moves.
   * - `tyres`, `seats`: each its own.
   */
  export type Colored =
    | "body"
    | "struts"
    | "tyres"
    | "blades"
    | "spinner"
    | "glass"
    | "trim"
    | "seats"
    | "controls";

  /** The authored colors of an aircraft whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = AIRCRAFT_COLORS;

  /** Units of the dimensions. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    AIRCRAFT_UNITS;

  /** The Cessna 172S's dimensions and mass band, with their sources. */
  export const BANDS: Readonly<Record<DrawnDimension, IAutoMovieModelBand | IAutoMovieModelValue>> =
    AIRCRAFT_BANDS;

  /** Reference airframe proportions and measurements. */
  export const REFERENCE = {
    spinnerAheadRatio: 0.3,
    firewallAheadRatio: 0.18,
    wingLeadAheadRatio: 0.1,
    fuselageBottomRatio: 0.25,
    roofRatio: 0.72,
    tailBottomRatio: 0.42,
    tailTopRatio: 0.53,
    fuselageWidthRatio: 0.1,
    tailHalfWidthRatio: 0.15,
    cowlHalfWidthRatio: 0.55,
    cowlHalfHeight: 0.25,
    wingThicknessRatio: 0.12,
    strutChordRatio: 0.3,
    strutRootRatio: 0.2,
    strutReachRatio: 0.55,
    strutRadius: 0.04,
    tailplaneSpanRatio: 0.42,
    tailplaneChordRatio: 0.13,
    tailplaneThicknessRatio: 0.08,
    finRootRatio: 0.17,
    finTipRatio: 0.07,
    finThickness: 0.08,
    trackRatio: 0.23,
    mainTyreRadius: 0.22,
    noseTyreRadius: 0.18,
    tyreWidth: 0.15,
    gearLegRadius: 0.03,
    spinnerRadius: 0.17,
    bladeChord: 0.12,
    bladeThickness: 0.03,
  } as const;

  /**
   * What an aircraft part is made to. A size left open is drawn from {@link BANDS} by the seed
   * of the use, or takes the middle of its range.
   */
  export interface IPartParams {
    /** Spinner to tail in metres. */
    readonly length?: IAutoMovieModelDeclaration.IBind<number, string>;

    /** Wingtip to wingtip in metres. */
    readonly span?: IAutoMovieModelDeclaration.IBind<number, string>;

    /** Ground to the fin's top in metres. */
    readonly height?: IAutoMovieModelDeclaration.IBind<number, string>;

    /** Wing area in square metres. */
    readonly wingArea?: IAutoMovieModelDeclaration.IBind<number, string>;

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
   * Declare the aircraft as a part whose controls, ports and sites carry the names of
   * {@link Affordance}. Its `base` port is on the ground under the main axle.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareAircraftPart(params);
  }
}
