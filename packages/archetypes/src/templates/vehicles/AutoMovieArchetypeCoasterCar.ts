import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartLeaf, IAutoMoviePartUse } from "@automovie/interface";
import { declareCoasterCarPart } from "../../internal/templates/coasterCar/declareCoasterCarPart";

/** A single-seat coaster car on four rolling wheels. */
export namespace AutoMovieArchetypeCoasterCar {
  export type Affordance = "seat" | "boarding" | "running" | "restraint" | "restraintBar";
  export type Slot = IAutoMoviePart | IAutoMoviePartUse;
  export type Dimension =
    | "width" | "length" | "floorHeight" | "seatWidth" | "seatDepth" | "seatHeight"
    | "backHeight" | "seatAside" | "panelHeight" | "boardingDepth" | "wheelDiameter"
    | "wheelWidth" | "lapHeight" | "mass";
  export type Colored = "shell" | "upholstery" | "steel" | "wheels";
  export const COLORS: Readonly<Record<Colored, string>> = {
    shell: "#c0392b", upholstery: "#2d3136", steel: "#8b9198", wheels: "#4a4f55",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    width: "m", length: "m", floorHeight: "m", seatWidth: "m", seatDepth: "m", seatHeight: "m",
    backHeight: "m", seatAside: "m", panelHeight: "m", boardingDepth: "m", wheelDiameter: "m",
    wheelWidth: "m", lapHeight: "m", mass: "kg",
  };
  export const REFERENCE: Readonly<Record<Dimension, number>> = {
    width: 0.85, length: 1.4, floorHeight: 0.35, seatWidth: 0.48, seatDepth: 0.42, seatHeight: 0.32,
    backHeight: 0.55, seatAside: 0, panelHeight: 0.5, boardingDepth: 0.2, wheelDiameter: 0.16,
    wheelWidth: 0.08, lapHeight: 0.25, mass: 180,
  };
  export interface IPartParams extends Readonly<Partial<Record<Dimension, IAutoMovieModelDeclaration.IBind<number, string>>>> {
    readonly restraint?: boolean;
    readonly seat?: Slot;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareCoasterCarPart(params, { colors: COLORS, reference: REFERENCE });
  }
}