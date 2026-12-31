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
import { AutoMovieArchetypeDraw } from "../../primitives/assembly/AutoMovieArchetypeDraw";

const GOBED_SOURCE = {
  type: "web" as const,
  title: "Stryker GoBed II bed specification sheet",
  address: "https://www.stryker.com/us/en/acute-care/products/gobed-ii.html",
} as const;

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
  export const BUILD: Readonly<IBuild> = {
    lowest: 0.368,
    highest: 0.737,
    caster: 0.152,
    casterWidth: 0.03,
    casterRoom: 0.02,
    casterMount: 0.5,
    casterTrail: 0.03,
    casterArm: 0.008,
    casterSpread: 1 / 3,
    chassis: 0.06,
    column: 0.06,
    columnPlace: 0.25,
    columnFloor: 0.05,
    columnWall: 0.009,
    columnPlay: 0.001,
    deck: 0.04,
    panel: 0.02,
    backrest: 0.4,
    backrestTurn: 60,
    mattressDensity: 0.3,
  };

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
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = {
    width: AutoMovieArchetypeDraw.value("m", 0.91, { ...GOBED_SOURCE, reads: "the patient surface" }),
    length: AutoMovieArchetypeDraw.value("m", 2.13, { ...GOBED_SOURCE, reads: "the patient surface" }),
    overallLength: AutoMovieArchetypeDraw.value("m", 2.394, GOBED_SOURCE),
    overallWidth: AutoMovieArchetypeDraw.value("m", 1.016, GOBED_SOURCE),
    litter: AutoMovieArchetypeDraw.band("m", 0.368, 0.737, { ...GOBED_SOURCE, reads: "the litter top's range" }),
    rail: AutoMovieArchetypeDraw.value("m", 0.22, {
      type: "web",
      title: "Hospital bed siderail height estimate",
      address: "https://www.stryker.com/us/en/acute-care/products/gobed-ii.html",
    }),
  };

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
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareHospitalBedPart(params);
  }
}
