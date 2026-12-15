import type { IAutoMovieLoftChain } from "../../construction/assembly/IAutoMovieLoftChain";
import type { AutoMovieVector3Tuple } from "../../geometry/primitive/AutoMovieVector3Tuple";
import type { IAutoMovieContourLoft64 } from "../../geometry/loft/IAutoMovieContourLoft64";
import type { IAutoMovieHumanBodyCalibration } from "../anthropometry/IAutoMovieHumanBodyCalibration";
import type { IAutoMovieHumanDigitCentreLine } from "../limb/IAutoMovieHumanDigitCentreLine";
import type { IAutoMovieHumanHandJoints } from "./IAutoMovieHumanHandJoints";
import type { IAutoMovieHumanHandMeasures } from "../anthropometry/IAutoMovieHumanHandMeasures";
import type { IAutoMovieHumanHandPalm } from "../hand/IAutoMovieHumanHandPalm";
import type { IAutoMovieHumanHandScales } from "../hand/IAutoMovieHumanHandScales";
import type { IAutoMovieHumanHandWrist } from "../hand/IAutoMovieHumanHandWrist";
import type { IAutoMovieHumanNailWindow } from "../hand/IAutoMovieHumanNailWindow";
import type { IAutoMovieHumanSurfacePole } from "../lofting/IAutoMovieHumanSurfacePole";

/**
 * Type contracts exchanged by AutoMovieHumanHandConstruction; runtime
 * evaluation remains in Human.
 */
export namespace IAutoMovieHumanHandConstruction {
  /** Authored fixed contour topology before JSON tuple and literal restoration. */
  export interface IFixedContourInput {
    /** Physical original section coordinates and their closed coefficient loops. */
    sections: IFixedContourInputSection[];
    /** Original section-to-section component incidence. */
    intervals?: IAutoMovieContourLoft64["intervals"];
    /** Observed source events with their physical coordinate and incident loops. */
    events: IFixedContourInputEvent[];
    /** Original physical chord budget in millimetres. */
    chordToleranceMm: number;
  }

  /** What one side's hand reads. */
  export interface IInput<A extends IAutoMovieHumanHandWrist> {
    /**
     * Calibration the body's surface is built on, for the knuckle section's
     * skin.
     */
    calibration: IAutoMovieHumanBodyCalibration;

    /** Which side; the hand is built in the left frame either way. */
    side: "left" | "right";

    /** The person's hand measures for this side. */
    given: IAutoMovieHumanHandMeasures;

    /** Hand tape over knuckles II to V, mm. */
    circumference: number;

    /** Wrist tape at stylion, mm. */
    wristTape: number;

    /** The arm the hand grows out of, built for a set of scales. */
    makeArm: (measures: IAutoMovieHumanHandScales) => A;

    /** Identity of the arm and the hand's inputs, for the skin targets' cache. */
    key: string;

    /** Whether to build the chains; the skeleton needs only the landmarks. */
    lofted: boolean;
  }

  /**
   * One side's hand: the solve, the landmarks the skeleton stands on, and the
   * chains.
   */
  export interface IBuilt<A extends IAutoMovieHumanHandWrist> {
    /** The hand's scales as solved. */
    measures: IAutoMovieHumanHandScales;

    /** The arm built with those scales. */
    law: A;

    /** The knuckles and the thumb's base, left frame. */
    joints: IAutoMovieHumanHandJoints;

    /**
     * Each digit's centre line, joints and tip in world millimetres on this
     * side, thumb first.
     */
    lines: IAutoMovieHumanDigitCentreLine[];

    /** The thumb's carpometacarpal and metacarpophalangeal joints, this side. */
    thumb: IBuiltThumb;

    /** The palm's chain, absent when not lofted. */
    palm: IAutoMovieLoftChain | null;

    /** The digits' chains, thumb first; empty when not lofted. */
    digits: IAutoMovieLoftChain[];

    /** The digits' poles, thumb first; empty when not lofted. */
    poles: IAutoMovieHumanSurfacePole[];

    /**
     * The digits' nail plates on their chains, thumb first; empty when not
     * lofted.
     */
    nails: IAutoMovieHumanNailWindow[];
  }

  /** One element of `loops` of one element of `sections` of `IFixedContourInput`. */
  export interface IFixedContourInputSectionLoop {
    /**
     * Closed source curve in its declared section chart; coefficient and
     * derivative units follow that curve's parameter.
     */
    curve: IAutoMovieHumanHandPalm.IFixedCurveInput;
    /**
     * Signed loop winding in its section plane; the contour builder admits
     * the supported orientation.
     */
    winding: number;
  }

  /** One element of `events` of `IFixedContourInput`. */
  export interface IFixedContourInputEvent {
    /**
     * Stable source or geometric-part identity used to join the record to its
     * consumer.
     */
    name: string;
    /**
     * Physical coordinate of this section or event along the original source
     * axis, millimetres.
     */
    coordinateMm: number;
    /**
     * Source-axis coordinate of the section immediately before the event,
     * millimetres.
     */
    beforeMm: number;
    /**
     * Source-axis coordinate of the section immediately after the event,
     * millimetres.
     */
    afterMm: number;
    /** Indices of the incident loops in the section before this event. */
    before: number[];
    /** Indices of the incident loops in the section after this event. */
    after: number[];
    /**
     * Source representation or event kind, restored to the owning contour
     * contract by the Human builder.
     */
    kind: string;
    /**
     * Whether this event has the declared regular correspondence between its
     * incident loops.
     */
    regular: boolean;
    /**
     * Terminal source point in millimetres, or null when the event has no
     * terminal point.
     */
    terminal: number[] | null;
  }

  /** The `thumb` of `IBuilt`. */
  export interface IBuiltThumb {
    /**
     * Thumb carpometacarpal joint centre in the body's registered frame,
     * millimetres.
     */
    cmc: AutoMovieVector3Tuple;
    /**
     * Thumb metacarpophalangeal joint centre in the body's registered frame,
     * millimetres.
     */
    mcp: AutoMovieVector3Tuple;
  }

  /** One element of `sections` of `IFixedContourInput`. */
  export interface IFixedContourInputSection {
    /**
     * Physical coordinate of this section or event along the original source
     * axis, millimetres.
     */
    coordinateMm: number;
    /**
     * Ordered section boundary loops, retaining the original component
     * correspondence and orientation.
     */
    loops: IFixedContourInputSectionLoop[];
  }
}
