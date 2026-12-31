export type AircraftSide = "left" | "right";
export type AircraftDrawnDimension = "length" | "span" | "height" | "mass" | "wingArea";
export type AircraftFormDimension =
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
export type AircraftDimension = AircraftDrawnDimension | AircraftFormDimension | "chord";
export type AircraftColored =
  | "body"
  | "struts"
  | "tyres"
  | "blades"
  | "spinner"
  | "glass"
  | "trim"
  | "seats"
  | "controls";
export type AircraftAffordance =
  | "propeller"
  | `${AircraftSide}${"Door" | "DoorGrip" | "DoorPull" | "SillEdge" | "Seat"}`
  | `${AircraftSide}${"Column" | "Yoke" | "YokeLeftGrip" | "YokeRightGrip"}`
  | `${AircraftSide}${"Pedal" | "SeatLeftPedal" | "SeatRightPedal"}`
  | `${AircraftSide}${"Flap" | "Aileron" | "Wheel"}`
  | "elevator"
  | "rudder"
  | "flapLever"
  | "flapKnob"
  | "throttle"
  | "throttleKnob"
  | "noseSteer"
  | "noseWheel";

export interface IAircraftSurface {
  readonly from: number;
  readonly to: number;
  readonly chord: number;
}

export interface IAircraftFittings {
  readonly leaf: { readonly play: number; readonly rail: number };
  readonly glass: { readonly windshield: number; readonly window: number };
  readonly handle: { readonly proud: number; readonly height: number; readonly length: number; readonly below: number; readonly ahead: number };
  readonly seat: { readonly cushion: number; readonly back: number; readonly base: { readonly width: number; readonly depth: number } };
  readonly yoke: {
    readonly column: number;
    readonly bar: number;
    readonly grip: { readonly diameter: number; readonly below: number; readonly above: number };
    readonly clear: number;
    readonly spare: number;
  };
  readonly pedal: { readonly width: number; readonly height: number; readonly thickness: number };
  readonly panel: { readonly thickness: number; readonly shield: number };
  readonly knob: { readonly diameter: number; readonly stem: number; readonly reach: number; readonly across: number; readonly below: number; readonly push: number; readonly turn: number };
}

export interface IAircraftBuild {
  readonly propeller: { readonly diameter: number; readonly clearance: number };
  readonly wheelbase: number;
  readonly steer: number;
  readonly skin: number;
  readonly door: { readonly behindStrut: number; readonly width: number; readonly sill: number; readonly header: number; readonly window: number; readonly swing: number };
  readonly seat: { readonly across: number; readonly width: number; readonly depth: number; readonly height: number; readonly back: number; readonly behind: number };
  readonly panel: { readonly ahead: number; readonly height: number };
  readonly yoke: { readonly height: number; readonly width: number; readonly pull: number; readonly push: number; readonly turn: number };
  readonly pedals: { readonly ahead: number; readonly apart: number; readonly travel: number };
  readonly surfaces: {
    readonly gap: number;
    readonly flap: IAircraftSurface & { readonly turn: number };
    readonly aileron: IAircraftSurface & { readonly turn: number };
    readonly elevator: IAircraftSurface & { readonly up: number; readonly down: number };
    readonly rudder: { readonly chord: number; readonly turn: number };
  };
  readonly edge: number;
  readonly fittings: IAircraftFittings;
}

export type DeepPartial<T> = {
  readonly [K in keyof T]?: T[K] extends object ? DeepPartial<T[K]> : T[K];
};
