import type { AutoMovieModelUnit, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMovieModelShapePattern, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { TREE_FIR_WOOD } from "../../internal/templates/tree/TREE_FIR_WOOD";
import { TREE_OAK_WOOD } from "../../internal/templates/tree/TREE_OAK_WOOD";
import { declareTreePart } from "../../internal/templates/tree/declareTreePart";

/** A standing tree with a crown of drawn leaves, on request with branches to climb. */
export namespace AutoMovieArchetypeTree {
  /** The kinds. */
  export type Kind = "whiteOak" | "douglasFir";

  /** Every kind. */
  export const KINDS: readonly Kind[] = ["whiteOak", "douglasFir"];

  /** A species group's biomass equation and its class's stem ratios. */
  export interface IEquation {
    b0: number;
    b1: number;
    stemWood: readonly [number, number];
    stemBark: readonly [number, number];
  }

  /** Jenkins et al. 2003 biomass equations. */
  export const JENKINS: Readonly<Record<Kind, IEquation>> = {
    whiteOak: { b0: -2.0127, b1: 2.4342, stemWood: [0.64, 0], stemBark: [0.05, 0] },
    douglasFir: { b0: -2.2304, b1: 2.4435, stemWood: [0.73, 0], stemBark: [0.05, 0] },
  };

  /** Breast height, metres. */
  export const BREAST_HEIGHT: number = 1.3716;

  /** The affordance ids. */
  export type Affordance = "trunk" | "bole" | `branch${number}` | `seat${number}`;

  /** The free tree dimensions. */
  export type TreeDimension = "height" | "dbh" | "crownBase" | "moisture";

  /** Lower branch dimensions. */
  export type BranchDimension = "branchHeight" | "branchGap" | "branchDiameter" | "branchLength";

  /** Every dimension. */
  export type Dimension = TreeDimension | BranchDimension | "branches" | "dryMass" | "dryStem";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = {
    height: "m", dbh: "m", crownBase: "", moisture: "", branchHeight: "m", branchGap: "m",
    branchDiameter: "m", branchLength: "m", branches: "", dryMass: "kg", dryStem: "kg",
  };

  /** Where the tree's own dimensions come from. */
  export type Source = "published" | "specimen";

  /** A species other than the kind's own, with its masses. */
  export interface ISpecies {
    readonly name: string;
    readonly dryMass: number;
    readonly dryStem: number;
  }

  /** The drawn limbs of the crown. */
  export interface IWood extends Pick<IAutoMovieModelShapePattern.IRound, "seed" | "limbs" | "first" | "radius" | "rounds" | "pull"> {
    width?: number;
  }

  /** The leaf or spray of needles. */
  export interface ILeaf {
    seed: number;
    length: IAutoMovieModelDeclaration.IExpression<never>;
    width: IAutoMovieModelDeclaration.IExpression<never>;
    widest: number;
    count: number;
    start: number;
    pitch: number;
    scaled: boolean;
    vary: number;
  }

  /** What has a color of its own. */
  export type Colored = "bark" | "leaf";

  /** How a tree is drawn. */
  export interface IForm {
    readonly root?: { readonly spread: IAutoMovieModelDeclaration.IExpression<never> };
    readonly wood: Readonly<IWood>;
    readonly leaf: Readonly<ILeaf>;
    readonly colors: Readonly<Record<Colored, string>>;
  }

  /** How each kind is drawn. */
  export const FORMS: Readonly<Record<Kind, IForm>> = {
    whiteOak: {
      root: { spread: 1.386 },
      wood: TREE_OAK_WOOD,
      leaf: { seed: 1, length: 0.12, width: 0.06, widest: 0.42, count: 12, start: 0.3, pitch: 35, scaled: true, vary: 0.2 },
      colors: { bark: "#6b4a2b", leaf: "#4f6b3a" },
    },
    douglasFir: {
      root: { spread: 1.244 },
      wood: TREE_FIR_WOOD,
      leaf: { seed: 2, length: 0.08, width: 0.02, widest: 0.42, count: 16, start: 0.25, pitch: 40, scaled: true, vary: 0.2 },
      colors: { bark: "#6b4a2b", leaf: "#35503a" },
    },
  };

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<Record<Kind, Readonly<Record<TreeDimension, IAutoMovieModelBand>>>> = {
    whiteOak: {
      height: { minimum: 15, maximum: 30, unit: "m", source: { type: "estimate", reason: "Mature white oak height." } },
      dbh: { minimum: 0.4, maximum: 1.0, unit: "m", source: { type: "estimate", reason: "Mature white oak diameter." } },
      crownBase: { minimum: 0.3, maximum: 0.6, unit: "", source: { type: "estimate", reason: "Oak crown base share." } },
      moisture: { minimum: 0.5, maximum: 0.9, unit: "", source: { type: "estimate", reason: "Green wood moisture share." } },
    },
    douglasFir: {
      height: { minimum: 25, maximum: 55, unit: "m", source: { type: "estimate", reason: "Mature Douglas-fir height." } },
      dbh: { minimum: 0.6, maximum: 1.4, unit: "m", source: { type: "estimate", reason: "Mature Douglas-fir diameter." } },
      crownBase: { minimum: 0.25, maximum: 0.55, unit: "", source: { type: "estimate", reason: "Fir crown base share." } },
      moisture: { minimum: 0.5, maximum: 0.9, unit: "", source: { type: "estimate", reason: "Green wood moisture share." } },
    },
  };

  /** The names a caller may choose from. */
  export const CHOICES = { kind: KINDS } as const;

  /** Optional partial form overrides accepted by {@link IPartParams.form}. */
  export interface IFormInput {
    readonly root?: IForm["root"];
    readonly wood?: Readonly<Partial<IWood>>;
    readonly leaf?: Readonly<Partial<ILeaf>>;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** The sizes of a tree that is one part. */
  export interface IPartParams {
    readonly kind?: Kind;
    readonly source?: Source;
    readonly species?: ISpecies;
    readonly height?: PartMeasure;
    readonly dbh?: PartMeasure;
    readonly crownBase?: PartMeasure;
    readonly moisture?: PartMeasure;
    readonly massKg?: PartMeasure;
    readonly branches?: number;
    readonly form?: Readonly<IFormInput>;
    readonly branchHeight?: PartMeasure;
    readonly branchGap?: PartMeasure;
    readonly branchLength?: PartMeasure;
    readonly branchDiameter?: PartMeasure;
    readonly rupture?: PartMeasure;
    readonly branchBend?: PartMeasure;
    readonly divergence?: number;
    readonly seatOut?: PartMeasure;
    readonly material?: string;
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /** Full parameters retained for callers that describe a specimen. */
  export interface IParams {
    kind: Kind;
    source?: Source;
    species?: ISpecies;
    colors?: Readonly<Partial<Record<Colored, string>>>;
    form?: Readonly<Record<string, unknown>>;
    id?: string;
  }

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /**
   * Declare a tree as one part that stands on its `base`.
   *
   * @param params The kind, the branches and the sizes.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareTreePart(params, FORMS, JENKINS, BREAST_HEIGHT, UNITS);
  }
}
