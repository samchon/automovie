import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareThrowingCirclePart } from "../../../internal/templates/sport-field/declareThrowingCirclePart";

/** A field throwing circle with sector lines or a javelin runway. */
export namespace AutoMovieArchetypeThrowingCircle {
  export type Event = "shot" | "discus" | "hammer" | "javelin";
  export type Affordance = "circle" | "arc";
  export type Shape = "circle" | "runway";
  export type Derived = "halfWidth" | "halfSector" | "stopEnd" | "stopChord" | "arcEnd" | "arcReach";
  export type Dimension =
    | "diameter" | "length" | "lineHeight" | "sunk" | "rim" | "line" | "lineLength"
    | "tape" | "sector" | "sectorNear" | "sectorLength" | "stopSpan" | "stopWidth"
    | "stopHeight" | "width" | "radius" | "arcWidth" | "mass" | Derived;
  export type Colored = "floor" | "runway" | "paint";
  export const COLORS: Readonly<Record<Colored, string>> = {
    floor: "#9a9ea3", runway: "#b5553a", paint: "#f4f4f0",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    diameter: "m", length: "m", lineHeight: "m", sunk: "m", rim: "m", line: "m",
    lineLength: "m", tape: "m", sector: "degrees", sectorNear: "m", sectorLength: "m",
    stopSpan: "degrees", stopWidth: "m", stopHeight: "m", width: "m", radius: "m",
    arcWidth: "m", mass: "kg", halfWidth: "m", halfSector: "degrees", stopEnd: "degrees",
    stopChord: "m", arcEnd: "degrees", arcReach: "m",
  };
  export const BANDS: Readonly<Record<Event, Readonly<Partial<Record<Dimension, import("@automovie/interface").IAutoMovieModelBand>>>>> = {
    shot: {}, hammer: {}, discus: {}, javelin: {},
  };
  export const CHOICES = { event: ["shot", "discus", "hammer", "javelin"] as readonly Event[] } as const;
  export const REFERENCE = { mass: 5, lineHeight: 0.005 } as const;

  export interface IPartParams {
    readonly event?: Event;
    readonly runway?: boolean;
    readonly stopBoard?: boolean;
    readonly diameter?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly sunk?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly rim?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly lineHeight?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly line?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly lineLength?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly tape?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly sector?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly sectorNear?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly sectorLength?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly stopSpan?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly stopWidth?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly stopHeight?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly length?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly width?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly radius?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly arcWidth?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly massKg?: IAutoMovieModelDeclaration.IExpression<string>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** Declare a throwing circle or javelin runway facing +Z. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareThrowingCirclePart(params);
  }
}
