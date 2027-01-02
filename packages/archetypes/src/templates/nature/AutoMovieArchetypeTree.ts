import { TREE_BANDS } from "../../internal/templates/tree/TREE_BANDS";
import { TREE_FORMS } from "../../internal/templates/tree/TREE_FORMS";
import { TREE_JENKINS } from "../../internal/templates/tree/TREE_JENKINS";
import { TREE_BREAST_HEIGHT } from "../../internal/templates/tree/TREE_BREAST_HEIGHT";
import { TREE_UNITS } from "../../internal/templates/tree/TREE_UNITS";
import type { AutoMovieModelUnit, IAutoMovieModelBand, IAutoMovieModelDeclaration, IAutoMovieModelShapePattern, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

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
  export const JENKINS: Readonly<Record<Kind, IEquation>> = TREE_JENKINS;

  /** Breast height, metres. */
  export const BREAST_HEIGHT: number = TREE_BREAST_HEIGHT;

  /** The affordance ids. */
  export type Affordance = "trunk" | "bole" | `branch${number}` | `seat${number}`;

  /** The free tree dimensions. */
  export type TreeDimension = "height" | "dbh" | "crownBase" | "moisture";

  /** Lower branch dimensions. */
  export type BranchDimension = "branchHeight" | "branchGap" | "branchDiameter" | "branchLength";

  /** Every dimension. */
  export type Dimension = TreeDimension | BranchDimension | "branches" | "dryMass" | "dryStem";

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> = TREE_UNITS;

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
  export const FORMS: Readonly<Record<Kind, IForm>> = TREE_FORMS;

  /** Published bands for mature trees, with crown base measured from the ground. */
  export const BANDS: Readonly<Record<Kind, Readonly<Record<TreeDimension, IAutoMovieModelBand>>>> = TREE_BANDS;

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
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareTreePart(params);
  }
}
