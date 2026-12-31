import type { AutoMovieModelUnit, IAutoMovieModelBand, IAutoMovieModelSource, IAutoMovieModelValue } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import type { AircraftColored, AircraftDimension, AircraftDrawnDimension, AircraftFormDimension, IAircraftBuild } from "./types";

const noted = (source: IAutoMovieModelSource.IWeb, reads: string): IAutoMovieModelSource.IWeb =>
  ({ ...source, reads });

const EASA: IAutoMovieModelSource = {
  type: "web",
  title: "EASA TCDS A.024, Cessna 172 series, model 172S",
  address: "https://www.easa.europa.eu/es/downloads/7423/en",
};
const AOPA: IAutoMovieModelSource = {
  type: "web",
  title: "AOPA aircraft fact sheet, Cessna 172",
  address: "https://www.aopa.org/go-fly/aircraft-and-ownership/aircraft-fact-sheets/cessna-172",
};

export const AIRCRAFT_BANDS: Readonly<Record<AircraftDrawnDimension, IAutoMovieModelBand | IAutoMovieModelValue>> = {
  length: AutoMovieArchetypeDraw.value("m", 8.28, noted(AOPA, "length 27 ft 2 in (8.28 m)")),
  span: AutoMovieArchetypeDraw.value("m", 11, noted(EASA, "span 10.9982 m (36.08 ft)")),
  height: AutoMovieArchetypeDraw.value("m", 2.72, noted(AOPA, "height 8 ft 11 in (2.72 m)")),
  wingArea: AutoMovieArchetypeDraw.value("m2", 174 * (0.3048 * 0.3048), {
    type: "document",
    title: "Textron Aviation, Cessna 172S Pilot's Operating Handbook",
    place: "section 1",
    reads: "wing area 174 sq ft",
  }),
  mass: AutoMovieArchetypeDraw.band("kg", 744, 1157, {
    type: "several",
    sources: [
      noted(AOPA, "empty weight from 1,641 lb (744 kg)"),
      noted(EASA, "maximum takeoff weight 1157 kg (2550 lb)"),
    ],
  }),
};

export const AIRCRAFT_BUILD: Readonly<IAircraftBuild> = {
  propeller: { diameter: 76 * AutoMovieArchetypeUnits.INCH, clearance: 11.25 * AutoMovieArchetypeUnits.INCH },
  wheelbase: 65 * AutoMovieArchetypeUnits.INCH,
  steer: 10,
  skin: 0.03,
  door: { behindStrut: 0.08, width: 0.8, sill: 0.08, header: 0.1, window: 0.5, swing: 70 },
  seat: { across: 0.27, width: 0.42, depth: 0.45, height: 0.3, back: 0.6, behind: 0.05 },
  panel: { ahead: 0.25, height: 0.3 },
  yoke: { height: 0.6, width: 0.3, pull: 0.15, push: 0.12, turn: 90 },
  pedals: { ahead: 0.6, apart: 0.2, travel: 0.07 },
  surfaces: {
    gap: 0.006,
    flap: { from: 0.14, to: 0.54, chord: 0.25, turn: 30 },
    aileron: { from: 0.56, to: 0.95, chord: 0.2, turn: 18 },
    elevator: { from: 0.18, to: 0.96, chord: 0.4, up: 28, down: 23 },
    rudder: { chord: 0.6, turn: 17 },
  },
  edge: 0.006,
  fittings: {
    leaf: { play: 0.005, rail: 0.06 },
    glass: { windshield: 0.006, window: 0.004 },
    handle: { proud: 0.03, height: 0.025, length: 0.12, below: 0.04, ahead: 0.14 },
    seat: { cushion: 0.12, back: 0.08, base: { width: 0.294, depth: 0.315 } },
    yoke: { column: 0.024, bar: 0.03, grip: { diameter: 0.028, below: 0.04, above: 0.1 }, clear: 0.06, spare: 0.05 },
    pedal: { width: 0.09, height: 0.2, thickness: 0.02 },
    panel: { thickness: 0.03, shield: 0.015 },
    knob: { diameter: 0.032, stem: 0.012, reach: 0.09, across: 0.04, below: 0.21, push: 0.07, turn: 45 },
  },
};

export const AIRCRAFT_COLORS: Readonly<Record<AircraftColored, string>> = {
  body: "#ecebe6",
  struts: "#b9b9b4",
  tyres: "#1d1d1d",
  blades: "#2b2b2b",
  spinner: "#9b2328",
  glass: "#a9c4d6",
  trim: "#55595f",
  seats: "#7d7468",
  controls: "#26282b",
};

export const AIRCRAFT_UNITS: Readonly<Record<AircraftDimension, AutoMovieModelUnit>> = {
  length: "m",
  span: "m",
  height: "m",
  wingArea: "m2",
  chord: "m",
  mass: "kg",
  spinnerAheadRatio: "",
  firewallAheadRatio: "",
  wingLeadAheadRatio: "",
  fuselageBottomRatio: "",
  roofRatio: "",
  tailBottomRatio: "",
  tailTopRatio: "",
  fuselageWidthRatio: "",
  tailHalfWidthRatio: "",
  cowlHalfWidthRatio: "",
  cowlHalfHeight: "m",
  wingThicknessRatio: "",
  strutChordRatio: "",
  strutRootRatio: "",
  strutReachRatio: "",
  strutRadius: "m",
  tailplaneSpanRatio: "",
  tailplaneChordRatio: "",
  tailplaneThicknessRatio: "",
  finRootRatio: "",
  finTipRatio: "",
  finThickness: "m",
  trackRatio: "",
  mainTyreRadius: "m",
  noseTyreRadius: "m",
  tyreWidth: "m",
  gearLegRadius: "m",
  spinnerRadius: "m",
  bladeChord: "m",
  bladeThickness: "m",
};

export const AIRCRAFT_REFERENCE: Readonly<Record<AircraftFormDimension, number>> = {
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
};

export const AIRCRAFT_SIDES = {
  pairs: [
    ...["Door", "DoorGrip", "DoorPull", "DoorRelease", "SillEdge", "Seat", "Flap", "Aileron", "Wheel", "Column", "Yoke", "Pedal"].map(
      (name) => [`left${name}`, `right${name}`] as const,
    ),
    ["leftSeatLeftPedal", "rightSeatRightPedal"],
    ["leftSeatRightPedal", "rightSeatLeftPedal"],
    ["leftYokeLeftGrip", "rightYokeRightGrip"],
    ["leftYokeRightGrip", "rightYokeLeftGrip"],
  ] as const,
  opposed: [
    "propeller",
    "leftAileron",
    "rightAileron",
    "rudder",
    "noseSteer",
    "leftYoke",
    "rightYoke",
    "leftPedal",
    "rightPedal",
  ] as const,
};
