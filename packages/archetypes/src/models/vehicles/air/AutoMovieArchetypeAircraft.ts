import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelBand,
} from "@automovie/interface";

import { AIRCRAFT_BANDS } from "../../../internal/aircraft-geometry/AIRCRAFT_BANDS";
import { AIRCRAFT_BUILD } from "../../../internal/aircraft-geometry/AIRCRAFT_BUILD";
import { AIRCRAFT_UNITS } from "../../../internal/aircraft-geometry/AIRCRAFT_UNITS";
import { createAircraft } from "../../../internal/aircraft-geometry/createAircraft";

/** Constructs a high-wing light aircraft that the fixed-wing laws fly. */
export namespace AutoMovieArchetypeAircraft {
  /**
   * A Cessna 172S-class high-wing single-engine aircraft standing on its
   * tricycle gear, `+Y` up and its nose toward `+Z`, as
   * `AutoMovieMotionAircraft` reads a rig. The origin is on the ground midway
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
   *   opens it. `leftDoorHandle` is outside it, `leftDoorPull` inside and
   *   `leftSill` the edge a person climbs over.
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
    | `${Side}${"Door" | "DoorHandle" | "DoorPull" | "Sill" | "Seat"}`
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
  export interface IParams extends Partial<Record<DrawnDimension, number>>, Record<FormDimension, number> {
    /** Where the production declares this model. */
    location: IAutoMovieCompilerLocation;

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

  /** Units of the dimensions. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    AIRCRAFT_UNITS;

  /** The Cessna 172S's dimensions and mass band, with their sources. */
  export const BANDS: Readonly<Record<DrawnDimension, IAutoMovieModelBand>> =
    AIRCRAFT_BANDS;
}
