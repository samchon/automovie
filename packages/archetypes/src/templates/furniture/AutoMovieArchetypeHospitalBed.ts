import { HOSPITAL_BED_BUILD } from "../../internal/templates/hospital-bed/HOSPITAL_BED_BUILD";
import { HOSPITAL_BED_BANDS } from "../../internal/templates/hospital-bed/HOSPITAL_BED_BANDS";
import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareHospitalBedPart } from "../../internal/templates/hospital-bed/declareHospitalBedPart";

/** Constructs a hospital bed that rolls, lifts, sits up and drops its rails. */
export namespace AutoMovieArchetypeHospitalBed {
  /** Patient and outer frame dimensions, litter height, mattress thickness and rail rise in m, mass in kg. */
  export type Dimension =
    | "length"
    | "litter"
    | "mass"
    | "overallLength"
    | "overallWidth"
    | "rail"
    | "thickness"
    | "width";

  /** The affordance ids. */
  export type Affordance =
    | "lift"
    | "liftStage"
    | `caster${1 | 2 | 3 | 4}${"Swivel" | "Roll"}`
    | "leftRailGrip"
    | "rightRailGrip"
    | "leftRailDrop"
    | "rightRailDrop"
    | "backrestTurn"
    | "leftSide"
    | "rightSide"
    | "top";

  /** What a hospital bed is made to. */
  export interface IBuild {
    readonly lowest: number;
    readonly highest: number;
    readonly caster: number;
    readonly casterWidth: number;
    readonly casterRoom: number;
    readonly casterMount: number;
    readonly casterTrail: number;
    readonly casterArm: number;
    readonly casterSpread: number;
    readonly chassis: number;
    readonly column: number;
    readonly columnPlace: number;
    readonly columnFloor: number;
    readonly columnWall: number;
    readonly columnPlay: number;
    readonly deck: number;
    readonly panel: number;
    readonly backrest: number;
    readonly backrestTurn: number;
    readonly mattressDensity: number;
  }

  /** The build where the author states none. */
  export const BUILD: Readonly<IBuild> = HOSPITAL_BED_BUILD;

  /** What has a color of its own. */
  export type Colored = "frame" | "mattress" | "tyre";

  /** The authored colors, as `#rrggbb`. */
  export const COLORS: Readonly<Record<Colored, string>> = {
    frame: "#c9cdd2",
    mattress: "#d9cfae",
    tyre: "#3a3d42",
  };

  /** Metres for lengths and kilograms for the mass. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    length: "m",
    litter: "m",
    mass: "kg",
    overallLength: "m",
    overallWidth: "m",
    rail: "m",
    thickness: "m",
    width: "m",
  };

  /** The published sizes. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = HOSPITAL_BED_BANDS;

  /** Reference measurements in metres and kilograms. */
  export const REFERENCE = { mass: 200, thickness: 0.15 } as const;

  /** What a hospital bed part is made to. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    readonly mass?: number;
    readonly squeeze?: IAutoMovieModelYieldSqueeze;
    readonly build?: Readonly<Partial<Omit<IBuild, "mattressDensity">>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** Declare a hospital bed as a part whose controls, ports and sites carry the names of {@link Affordance}. */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareHospitalBedPart(params);
  }
}
