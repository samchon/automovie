import type { AutoMovieModelUnit, IAutoMoviePartAssembly } from "@automovie/interface";

import type { CoasterCarColored } from "../../internal/templates/coasterCar/CoasterCarColored";
import type { CoasterCarDimension } from "../../internal/templates/coasterCar/CoasterCarDimension";
import type { CoasterCarSlot } from "../../internal/templates/coasterCar/CoasterCarSlot";
import type { ICoasterCarBuild } from "../../internal/templates/coasterCar/ICoasterCarBuild";
import type { ICoasterCarPartInput } from "../../internal/templates/coasterCar/ICoasterCarPartInput";
import { declareCoasterCarPart } from "../../internal/templates/coasterCar/declareCoasterCarPart";

/** A single-seat coaster car on four rolling wheels with revolved rims and optional latched lap bar. */
export namespace AutoMovieArchetypeCoasterCar {
  export type Affordance = "seat" | "boarding" | "running" | "restraint" | "restraintBar";
  export type Slot = CoasterCarSlot;
  export type Dimension = CoasterCarDimension;
  export type Colored = CoasterCarColored;
  export type ICarBuild = ICoasterCarBuild;
  export type IPartParams = ICoasterCarPartInput;

  export const COLORS: Readonly<Record<Colored, string>> = {
    shell: "#a52026",
    upholstery: "#393b43",
    steel: "#8a8d91",
    wheels: "#24262a",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    width: "m", length: "m", floorHeight: "m", seatWidth: "m", seatDepth: "m", seatHeight: "m",
    backHeight: "m", seatAside: "m", panelHeight: "m", boardingDepth: "m", wheelDiameter: "m",
    wheelWidth: "m", lapHeight: "m", mass: "kg",
  };
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    width: 1.16, length: 1.58, floorHeight: 0.38, seatWidth: 0.58, seatDepth: 0.45, seatHeight: 0.43,
    backHeight: 0.445, seatAside: 0.04, panelHeight: 0.28, boardingDepth: 0.8, wheelDiameter: 0.2,
    wheelWidth: 0.05, lapHeight: 0.18, mass: 180,
  };
  export const BUILD: Readonly<ICarBuild> = {
    floor: 0.11, panel: 0.05, back: 0.13, front: 0.2, seatBehind: 0.2,
    boardingAhead: 0.16, threshold: 0.2, ground: 0.03,
    wheelRoom: { beside: 0.01, above: 0.005 }, wheelbase: 0.64, bar: 0.02,
    lap: { beside: 0.03, ahead: 0.32, over: 0.05, turn: 60 },
  };

  /** Declare the single-seat coaster car assembly. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareCoasterCarPart({ colors: COLORS, reference: REFERENCE, build: BUILD }, params);
  }
}
