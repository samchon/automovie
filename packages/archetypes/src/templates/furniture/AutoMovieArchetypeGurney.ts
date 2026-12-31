import type {
  AutoMovieModelUnit,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelValue,
  IAutoMovieModelYieldSqueeze,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareGurneyPart } from "../../internal/templates/gurney/declareGurneyPart";
import { AutoMovieArchetypeDraw } from "../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";

const INCH: number = AutoMovieArchetypeUnits.INCH;
const PRIME_SOURCE = {
  type: "web" as const,
  title: "Stryker Prime Series stretchers specification sheet",
  address: "https://www.stryker.com/us/en/acute-care/products/prime-series-stretchers.html",
} as const;

/** Constructs a stretcher that rolls and lifts, with long-edge seat frames. */
export namespace AutoMovieArchetypeGurney {
  /** Patient and base footprint, litter height and mattress thickness in metres, plus mass in kg. */
  export type Dimension =
    | "length"
    | "litter"
    | "mass"
    | "overallLength"
    | "overallWidth"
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
    | "leftSide"
    | "rightSide"
    | "top";

  /** What a care bed undercarriage and optional siderail are made to. */
  export interface IBuild {
    readonly lowest: number;
    readonly highest: number;
    readonly caster: number;
    readonly casterWidth: number;
    readonly casterRoom: number;
    readonly casterMount: number;
    readonly casterTrail: number;
    readonly casterArm: number;
    readonly chassis: number;
    readonly column: number;
    readonly columnPlace: number;
    readonly columnFloor: number;
    readonly columnWall: number;
    readonly columnPlay: number;
    readonly deck: number;
    readonly siderail: Readonly<{ readonly rise: number; readonly thickness: number }> | null;
    readonly mattressDensity: number;
  }

  /** The build where the author states none. */
  export const BUILD: Readonly<IBuild> = {
    lowest: 0.527,
    highest: 0.864,
    caster: 0.2,
    casterWidth: 0.04,
    casterRoom: 0.02,
    casterMount: 0.5,
    casterTrail: 0.03,
    casterArm: 0.008,
    chassis: 0.06,
    column: 0.06,
    columnPlace: 0.25,
    columnFloor: 0.05,
    columnWall: 0.009,
    columnPlay: 0.001,
    deck: 0.04,
    siderail: null,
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
    thickness: "m",
    width: "m",
  };

  /** The published sizes. */
  export const BANDS: Readonly<Partial<Record<Dimension, IAutoMovieModelBand | IAutoMovieModelValue>>> = {
    width: AutoMovieArchetypeDraw.value("m", 26 * INCH, { ...PRIME_SOURCE, reads: "the patient surface" }),
    length: AutoMovieArchetypeDraw.value("m", 75.25 * INCH, { ...PRIME_SOURCE, reads: "the patient surface" }),
    overallLength: AutoMovieArchetypeDraw.value("m", 85 * INCH, PRIME_SOURCE),
    overallWidth: AutoMovieArchetypeDraw.value("m", 26 * INCH, { ...PRIME_SOURCE, reads: "with the siderails down" }),
    litter: AutoMovieArchetypeDraw.band("m", 0.527, 0.864, { ...PRIME_SOURCE, reads: "the height range" }),
    thickness: AutoMovieArchetypeDraw.value("m", 0.14, PRIME_SOURCE),
  };

  /** Reference empty mass in kilograms. */
  export const REFERENCE = { mass: 100 } as const;

  /** What a stretcher part is made to. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    readonly mass?: number;
    readonly squeeze?: IAutoMovieModelYieldSqueeze;
    readonly build?: Readonly<Partial<Omit<IBuild, "mattressDensity">>>;
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /** Declare a stretcher as a part whose controls, ports and sites carry the names of {@link Affordance}. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareGurneyPart(params);
  }
}
