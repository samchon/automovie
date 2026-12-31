import type { IAutoMovieModelBand, IAutoMovieModelValue, AutoMovieModelUnit } from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import type { IHelicopterBuild } from "./IHelicopterBuild";

type DrawnDimension = "length" | "width" | "height" | "rotor" | "tailRotor" | "mass";
type FormDimension =
  | "noseAheadRatio" | "shoulderBehindRatio" | "cabinBackRatio" | "skidAheadRatio"
  | "finRatio" | "floorRatio" | "roofRatio" | "boomRatio" | "chinRatio" | "noseTopRatio"
  | "noseHalfRatio" | "boomHalfRatio" | "boomTaperRatio" | "treadRatio"
  | "hubRadius" | "mastRadius" | "skidRadius" | "mainChord" | "tailChord"
  | "bladeThickness" | "tailHubOffset" | "finThickness";
type Dimension = DrawnDimension | FormDimension;
type Colored = "body" | "trim" | "blades" | "glass" | "seats" | "controls" | "skids";

const EASA_SOURCE = {
  type: "web" as const,
  title: "EASA TCDS EASA.IM.R.121, issue 07, 8 January 2025, section 2",
  address: "https://www.easa.europa.eu/en/downloads/7929/en" as const,
  reads: "R44 II",
};
const ROBINSON_SOURCE = {
  type: "web" as const,
  title: "Robinson Helicopter Company, R44 Raven II specifications",
  address: "https://www.robinsonheli.com/helicopters/r44-raven-ii-clipper-ii" as const,
};

export const HELICOPTER_CONSTANTS = {
  build: {
    mainRotor: { blades: 2, pitch: 12.5 },
    tailRotor: { blades: 2, left: 19, right: 16, gearing: 5.95, shaft: 0.03 },
    trailing: 0.002, thickest: 0.25, engine: 0.75, skin: 0.03, glass: 0.005, waist: 0.45, crossTube: 4,
    door: { ahead: 0.05, front: 0.8, post: 0.06, rear: 0.65, sill: 0.08, header: 0.1, play: 0.005, rail: 0.06, swing: 70 },
    handle: { proud: 0.03, height: 0.025, length: 0.12, below: 0.04, inset: 0.14 },
    seat: { across: 0.27, width: 0.42, depth: 0.45, height: 0.3, cushion: 0.12, base: 0.3, back: 0.6, backThickness: 0.08, frontBehind: 0.15, rearBehind: 0.26 },
    cyclic: { ahead: 0.1, height: 0.6, reach: 0.27, radius: 0.014, grip: 0.12, pitch: 15, roll: 12 },
    collective: { beside: 0.025, height: 0.22, behind: 0.4, length: 0.45, grip: 0.13, radius: 0.014, rod: 0.0098, raise: 25 },
    pedals: { ahead: 0.5, height: 0.25, apart: 0.18, width: 0.09, tall: 0.16, thickness: 0.018, travel: 0.07 },
    console: { ahead: 0.4, width: 0.2, height: 0.6, depth: 0.12, base: 0.11 },
  } as Readonly<IHelicopterBuild>,
  colors: {
    body: "#efeee9", trim: "#8e8f8b", blades: "#34363a", glass: "#a9c4d6", seats: "#7d7468", controls: "#26282b", skids: "#80868d",
  } as Readonly<Record<Colored, string>>,
  units: {
    length: "m", width: "m", height: "m", rotor: "m", tailRotor: "m", mass: "kg",
    noseAheadRatio: "", shoulderBehindRatio: "", cabinBackRatio: "", skidAheadRatio: "",
    finRatio: "", floorRatio: "", roofRatio: "", boomRatio: "", chinRatio: "", noseTopRatio: "",
    noseHalfRatio: "", boomHalfRatio: "", boomTaperRatio: "", treadRatio: "",
    hubRadius: "m", mastRadius: "m", skidRadius: "m", mainChord: "m", tailChord: "m",
    bladeThickness: "m", tailHubOffset: "m", finThickness: "m",
  } as Readonly<Record<Dimension, AutoMovieModelUnit>>,
  bands: {
    length: AutoMovieArchetypeDraw.value("m", 11.66, EASA_SOURCE),
    width: AutoMovieArchetypeDraw.value("m", 1.28, EASA_SOURCE),
    height: AutoMovieArchetypeDraw.value("m", 3.28, EASA_SOURCE),
    rotor: AutoMovieArchetypeDraw.value("m", 10.06, EASA_SOURCE),
    tailRotor: AutoMovieArchetypeDraw.value("m", 1.47, EASA_SOURCE),
    mass: AutoMovieArchetypeDraw.band("kg", 683, 1134, ROBINSON_SOURCE),
  } as Readonly<Record<DrawnDimension, IAutoMovieModelBand | IAutoMovieModelValue>>,
  reference: {
    length: 11.66, width: 1.28, height: 3.28, rotor: 10.06, tailRotor: 1.47, mass: 908.5,
    noseAheadRatio: 0.16, shoulderBehindRatio: 0.07, cabinBackRatio: 0.06, skidAheadRatio: 0.03,
    finRatio: 0.05, floorRatio: 0.15, roofRatio: 0.64, boomRatio: 0.42, chinRatio: 0.15, noseTopRatio: 0.6,
    noseHalfRatio: 0.4, boomHalfRatio: 0.25, boomTaperRatio: 0.4, treadRatio: 1.7,
    hubRadius: 0.15, mastRadius: 0.07, skidRadius: 0.04, mainChord: 0.254, tailChord: 0.1,
    bladeThickness: 0.03, tailHubOffset: 0.12, finThickness: 0.05,
  } as Readonly<Record<DrawnDimension, number> & Record<FormDimension, number>>,
};
