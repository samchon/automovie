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
    whiteOak: { b0: -2.0127, b1: 2.4342, stemWood: [-0.3065, -5.424], stemBark: [-2.0129, -1.6805] },
    douglasFir: { b0: -2.2304, b1: 2.4435, stemWood: [-0.3737, -1.8055], stemBark: [-2.098, -1.1432] },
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

  const TREE_SILVICS = {
    type: "web",
    title: "USDA Forest Service, Silvics of North America, white oak (Quercus alba)",
    address: "https://research.fs.usda.gov/silvics/white-oak",
    reads: '"often 24 to 30 m (80 to 100 ft) in height and 91 to 122 cm (36 to 48 in) in d.b.h."',
  } as const;
  const TREE_CROWN = {
    type: "web",
    title: "USDA Forest Service, Allegheny National Forest 1998–2001 FHM, Table 4, p. 23, white oak",
    address: "https://research.fs.usda.gov/download/treesearch/21810.pdf",
    reads: "live crown ratios 25–49.9% and 50–74.9% account for 40.9% and 54.8% of basal area. Crown base is the complement",
  } as const;
  const TREE_MOISTURE = {
    type: "web",
    title: "Wood Handbook, FPL-GTR-190 (2010), Table 4-1, average moisture content of green wood",
    address: "https://research.fs.usda.gov/download/treesearch/37428.pdf",
    reads: "oak, white, heartwood 64 %, sapwood 78 %; p. 4-2",
  } as const;
  const TREE_WIND_RIVER = {
    type: "web",
    title: "Ishii and Wilson 2001, Canadian Journal of Forest Research 31:1250-1261, Table 1",
    address: "https://da.lib.kobe-u.ac.jp/da/kernel/90000778/90000778.pdf",
    reads: "six Douglas-firs of a 450-year stand at Wind River, Washington, 50.8 to 61.6 m tall and 87.1 to 153.5 cm d.b.h.; p. 1252",
  } as const;
  const TREE_LIVE_CROWN = {
    type: "web",
    title: "Hummel 2009, Northwest Science 83(3), p. 244",
    address: "https://research.fs.usda.gov/download/treesearch/34502.pdf",
    reads: "\"The LCR of the former (0.64) is greater than the latter (0.45)\", the live crown ratios of two 450-year Douglas-fir stands, the live crown's length over the tree's height; the crown base share is one less it",
  } as const;
  const TREE_FIR_MOISTURE = {
    type: "web",
    title: "Wood Handbook, FPL-GTR-190 (2010), Table 4-1, average moisture content of green wood",
    address: "https://research.fs.usda.gov/download/treesearch/37428.pdf",
    reads: "Douglas-fir, coast type, heartwood 37 %, sapwood 115 %; p. 4-2",
  } as const;

  /** Published bands for mature trees, with crown base measured from the ground. */
  export const BANDS: Readonly<Record<Kind, Readonly<Record<TreeDimension, IAutoMovieModelBand>>>> = {
    whiteOak: {
      height: { minimum: 24, maximum: 30, unit: "m", source: TREE_SILVICS },
      dbh: { minimum: 0.91, maximum: 1.22, unit: "m", source: TREE_SILVICS },
      crownBase: { minimum: 1 - 0.749, maximum: 1 - 0.25, unit: "", source: TREE_CROWN },
      moisture: { minimum: 0.64, maximum: 0.78, unit: "", source: TREE_MOISTURE },
    },
    douglasFir: {
      height: { minimum: 50.8, maximum: 61.6, unit: "m", source: TREE_WIND_RIVER },
      dbh: { minimum: 0.871, maximum: 1.535, unit: "m", source: TREE_WIND_RIVER },
      crownBase: { minimum: 1 - 0.64, maximum: 1 - 0.45, unit: "", source: TREE_LIVE_CROWN },
      moisture: { minimum: 0.37, maximum: 1.15, unit: "", source: TREE_FIR_MOISTURE },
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
    return declareTreePart(params, FORMS, JENKINS, BREAST_HEIGHT, UNITS, BANDS);
  }
}
