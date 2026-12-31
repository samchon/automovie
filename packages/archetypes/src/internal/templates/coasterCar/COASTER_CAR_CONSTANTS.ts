import type { AutoMovieModelUnit } from "@automovie/interface";

import type { CoasterCarColored } from "./CoasterCarColored";
import type { CoasterCarDimension } from "./CoasterCarDimension";
import type { ICoasterCarBuild } from "./ICoasterCarBuild";

export const COASTER_CAR_CONSTANTS = {
  colors: {
    shell: "#a52026",
    upholstery: "#393b43",
    steel: "#8a8d91",
    wheels: "#24262a",
  } as Readonly<Record<CoasterCarColored, string>>,
  units: {
    width: "m", length: "m", floorHeight: "m", seatWidth: "m", seatDepth: "m", seatHeight: "m",
    backHeight: "m", seatAside: "m", panelHeight: "m", boardingDepth: "m", wheelDiameter: "m",
    wheelWidth: "m", lapHeight: "m", mass: "kg",
  } as Readonly<Record<CoasterCarDimension, AutoMovieModelUnit>>,
  reference: {
    width: 1.16, length: 1.58, floorHeight: 0.38, seatWidth: 0.58, seatDepth: 0.45, seatHeight: 0.43,
    backHeight: 0.445, seatAside: 0.04, panelHeight: 0.28, boardingDepth: 0.8, wheelDiameter: 0.2,
    wheelWidth: 0.05, lapHeight: 0.18, mass: 180,
  } as Readonly<Record<CoasterCarDimension, number>>,
  build: {
    floor: 0.11, panel: 0.05, back: 0.13, front: 0.2, seatBehind: 0.2,
    boardingAhead: 0.16, threshold: 0.2, ground: 0.03,
    wheelRoom: { beside: 0.01, above: 0.005 }, wheelbase: 0.64, bar: 0.02,
    lap: { beside: 0.03, ahead: 0.32, over: 0.05, turn: 60 },
  } as Readonly<ICoasterCarBuild>,
};
