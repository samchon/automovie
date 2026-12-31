import type { AutoMovieModelUnit, IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { declareSiegeEnginePart } from "../../internal/templates/weapons/declareSiegeEnginePart";

/** A trebuchet or mangonel with its frame, arm, sling, winch and release pin. */
export namespace AutoMovieArchetypeSiegeEngine {
  export type Kind = "trebuchet" | "mangonel";
  export const KINDS: readonly Kind[] = ["trebuchet", "mangonel"];
  export type Affordance = "frame" | "pin" | "pouch" | "winch";
  export type Dimension =
    | "armLength" | "shortArm" | "armMass" | "counterweight" | "projectile" | "axleHeight"
    | "frameWidth" | "cocked" | "reach" | "upright" | "tipDrop" | "post" | "beam" | "boxSide"
    | "buttDiameter" | "tipDiameter" | "axleDiameter" | "pinDiameter" | "pinLength" | "pinTravel"
    | "winchHeight" | "drumDiameter" | "crankGrip" | "pouchWidth" | "pouchDepth" | "pouchWall"
    | "cordDiameter" | "slingLength" | "hookLength" | "hookAngle" | "release" | "winchRadius"
    | "winchRatio" | "mass";
  export type Sling = "folded" | "hung";
  export type Pull = "box" | "crew";
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;
  export type Colored = "wood" | "iron" | "cord";
  export const COLORS: Readonly<Record<Colored, string>> = {
    wood: "#6b5a3e", iron: "#5a5a5a", cord: "#645139",
  };
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    armLength: "m", shortArm: "m", armMass: "kg", counterweight: "kg", projectile: "kg",
    axleHeight: "m", frameWidth: "m", cocked: "degrees", reach: "degrees", upright: "degrees",
    tipDrop: "m", post: "m", beam: "m", boxSide: "m", buttDiameter: "m", tipDiameter: "m",
    axleDiameter: "m", pinDiameter: "m", pinLength: "m", pinTravel: "m", winchHeight: "m",
    drumDiameter: "m", crankGrip: "m", pouchWidth: "m", pouchDepth: "m", pouchWall: "m",
    cordDiameter: "m", slingLength: "m", hookLength: "m", hookAngle: "degrees", release: "degrees",
    winchRadius: "m", winchRatio: "", mass: "kg",
  };
  export const REFERENCE = {
    trebuchet: { armLength: 5.85, shortArm: 1.2, armMass: 450, counterweight: 2000, projectile: 15, axleHeight: 3.15, frameWidth: 2, cocked: 32, release: 70, winchRadius: 0.4, winchRatio: 15, mass: 6000 },
    mangonel: { armLength: 4.34, shortArm: 0.72, armMass: 60, counterweight: 500, projectile: 2.5, axleHeight: 3.6576, frameWidth: 3.6576, cocked: 0, release: 60, winchRadius: 0.4, winchRatio: 15, mass: 450 },
  } as const;
  export const CHOICES = { kind: KINDS } as const;
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;
  export interface IPartParams {
    readonly kind?: Kind;
    readonly pull?: Pull;
    readonly sling?: Sling;
    readonly armLength?: PartMeasure;
    readonly axleHeight?: PartMeasure;
    readonly frameWidth?: PartMeasure;
    readonly counterweight?: PartMeasure;
    readonly slingLength?: PartMeasure;
    readonly pinLength?: PartMeasure;
    readonly pinTravel?: PartMeasure;
    readonly totalKg?: PartMeasure;
    readonly kg?: PartMeasure;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly [key: string]: unknown;
  }

  /** Declare a siege engine with its frame, sling, winch and release controls. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareSiegeEnginePart(params);
  }
}
