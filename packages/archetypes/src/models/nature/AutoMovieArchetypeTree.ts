import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelBand,
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapePattern,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { TREE_BANDS } from "../../internal/vegetation-geometry/TREE_BANDS";
import { TREE_BREAST_HEIGHT } from "../../internal/vegetation-geometry/TREE_BREAST_HEIGHT";
import { TREE_FORMS } from "../../internal/vegetation-geometry/TREE_FORMS";
import { TREE_JENKINS } from "../../internal/vegetation-geometry/TREE_JENKINS";
import { TREE_KINDS } from "../../internal/vegetation-geometry/TREE_KINDS";
import { TREE_UNITS } from "../../internal/vegetation-geometry/TREE_UNITS";
import { createTreeArchetype } from "../../internal/vegetation-geometry/createTreeArchetype";
import type { PartMeasure } from "../../internal/animal-parts/PartMeasure";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";
import { declareTreePart } from "../../internal/nature-parts/declareTreePart";

/** A standing tree with a crown of drawn leaves, on request with branches to climb. */
export namespace AutoMovieArchetypeTree {
  /**
   * A standing tree: a mature white oak, an old-growth Douglas-fir, or a tree of
   * the author's own size, species and form.
   *
   * It stands on the ground at the origin, `+Y` up: a trunk of the drawn
   * diameter at breast height from the ground to its crown base, and above it
   * the crown's drawn limbs and leaves. A ball as deep as the crown is tall, which
   * is not drawn, carries the crown's mass and is what a body meets there; the
   * drawn limbs and leaves are no colliders. `trunk` is the bole's `+Z` face at
   * breast height, facing out, where a person leans on it or hides behind it.
   *
   * Its mass is green aboveground biomass: Jenkins et al. 2003's dry biomass
   * for the kind's species group (hard maple/oak/hickory/beech, Douglas-fir)
   * from the drawn diameter at breast height, times one plus the drawn green
   * moisture content; their hardwood or softwood component ratios give the
   * trunk its stem wood and bark and the crown the rest, so the balance stands
   * where the wood is. It stands rooted in soil, which no measured pair covers,
   * so its body carries no friction.
   *
   * Asked for `branches`, it also has that many lower branches, level rods from
   * the trunk turned the authored divergence apart and `branchGap` apart in height from
   * `branchHeight`, published as `branch<k>` bars and `seat<k>` astride seats
   * with the load each bears before its root ruptures at the wood's stated bending strength,
   * and the trunk as the `bole` bar. Their mass share comes from the crown's by
   * their wood volume against the trunk's.
   *
   * @param params The kind, the branch count and any dimension the author
   *   fixes.
   * @param seed Draws within each free dimension's band. An environment can supply the seed.
   * @returns The model declaration for compiler.model.
   */
  export function create(
    params: AutoMovieArchetypeTree.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeTree.Affordance,
    AutoMovieArchetypeTree.Dimension
  > {
    return createTreeArchetype(params, seed);
  }

  /**
   * The kinds:
   *
   * - `whiteOak`: a white oak.
   * - `douglasFir`: a Douglas-fir.
   */
  export type Kind = "whiteOak" | "douglasFir";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = TREE_KINDS;

  /** A species group's biomass equation and its class's stem ratios. */
  export interface IEquation {
    /** The group's intercept of ln(aboveground dry biomass, kg) on ln(dbh, cm). */
    b0: number;

    /** The group's slope. */
    b1: number;

    /** The class's stem wood ratio, exp(b0 + b1 / dbh in cm). */
    stemWood: readonly [number, number];

    /** The class's stem bark ratio, likewise. */
    stemBark: readonly [number, number];
  }

  /**
   * Jenkins, Chojnacky, Heath and Birdsey 2003, Forest Science 49(1):12-35
   * (https://ftp.forest.sr.unh.edu/Ollinger/PapersforFranklin/Jenkins%20et%20al.%202003%20National%20Biomass%20Estimators.pdf):
   * Table 4 (p. 20), ln of total aboveground dry biomass in kg is b0 + b1
   * ln(dbh in cm), for the hard maple/oak/hickory/beech group, which Table 1
   * (p. 16) gives Quercus alba, and the Douglas-fir group, which Table 3 (p.
   * 18) gives Pseudotsuga menziesii; Table 6 (p. 24), the hardwood and softwood
   * stem wood and bark ratios.
   */
  export const JENKINS: Readonly<Record<Kind, IEquation>> = TREE_JENKINS;

  /**
   * Breast height, metres: the 4.5 ft the USDA Forest Service's FIA National
   * Core Field Guide (version 5.0, 2010, 5.9.2, p. 113) measures DBH at,
   * "initially attempt to measure DBH at 4.5 ft"
   * (https://ww2.arb.ca.gov/sites/default/files/cap-and-trade/protocols/usforest/references/fia_nationalcorefieldguide.pdf).
   */
  export const BREAST_HEIGHT: number = TREE_BREAST_HEIGHT;

  /**
   * The affordance ids:
   *
   * - `trunk`: the bole's `+Z` face at breast height, facing out.
   * - `bole`, with branches only: the trunk as a vertical `bar` from the ground
   *   to the crown base, its `radius` the trunk's, for a hug and the feet.
   * - `branch<k>`, with branches only: lower branch `k` as a horizontal `bar`
   *   from the trunk face out, its `radius` and its `load` at the frame, half
   *   its length out.
   * - `seat<k>`, with branches only: an astride `seat` on branch `k`'s top
   *   `SEAT_OUT` from the trunk face, facing out along it, with its `load`
   *   there.
   */
  export type Affordance =
    | "trunk"
    | "bole"
    | `branch${number}`
    | `seat${number}`;

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the tree's, ground to crown top.
   * - `dbh`: the trunk's diameter at breast height.
   * - `crownBase`: the crown base's height as a share of the tree's.
   * - `moisture`: the green wood's moisture content, a share of its dry mass.
   */
  export type TreeDimension = "height" | "dbh" | "crownBase" | "moisture";

  /**
   * The lower branches' dimensions, drawn only when the tree has branches,
   * metres:
   *
   * - `branchHeight`: the lowest branch's axis above the ground.
   * - `branchGap`: the rise from each branch to the next.
   * - `branchDiameter`: each branch's diameter.
   * - `branchLength`: each branch's length from the trunk face.
   */
  export type BranchDimension =
    | "branchHeight"
    | "branchGap"
    | "branchDiameter"
    | "branchLength";

  /** Every dimension; `branches` is the count of lower branches. */
  export type Dimension = TreeDimension | BranchDimension | "branches" | "dryMass" | "dryStem";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieModelUnit>
  > = TREE_UNITS;

  /**
   * Where the tree's own dimensions come from: `published` draws a mature tree of
   * the kind, `specimen` takes the author's, such as a sapling's, and requires
   * each.
   */
  export type Source = "published" | "specimen";

  /** A species other than the kind's own, with its masses. */
  export interface ISpecies {
    /** What the tree is called, such as `silver birch`. */
    readonly name: string;

    /** Its dry mass above the ground, kilograms. */
    readonly dryMass: number;

    /** The dry mass of its trunk, wood and bark, kilograms. */
    readonly dryStem: number;
  }

  /**
   * The drawn limbs of the crown, as the engine's growth takes them. Lengths and
   * the first radius are in the limbs' own unit; the crown's depth and the
   * trunk's diameter give them their metres.
   */
  export interface IWood extends Pick<
    IAutoMovieModelShapePattern.IRound,
    "seed" | "limbs" | "first" | "radius" | "rounds" | "pull"
  > {
    /** The crown's width as a share of its depth; as it grew when absent. */
    width?: number;
  }

  /** The leaf, or the spray of needles, that the last limbs bear. */
  export interface ILeaf {
    /** Seed of the leaves' arrangement. */
    seed: number;

    /** Length, metres, or the limbs' own unit where `scaled`. */
    length: IAutoMovieModelDeclaration.IExpression<never>;

    /** Greatest width, in the same unit. */
    width: IAutoMovieModelDeclaration.IExpression<never>;

    /** Where it is widest, as a share of its length. */
    widest: number;

    /** Leaves on each of the last limbs. */
    count: number;

    /** Where along the limb the first may stand, as a share of it. */
    start: number;

    /** Angle off the limb, degrees. */
    pitch: number;

    /** Whether it is measured in the limbs' own unit instead of metres. */
    scaled: boolean;

    /** Most by which one differs in size, as a share. */
    vary: number;
  }

  /** What has a color of its own. */
  export type Colored = "bark" | "leaf";

  /** How a tree is drawn, `#rrggbb` for its colors. */
  export interface IForm {
    /** Estimated ground radius between buttresses' cardinal axes, as a multiple of bole radius. */
    readonly root?: { readonly spread: IAutoMovieModelDeclaration.IExpression<never> };
    readonly wood: Readonly<IWood>;
    readonly leaf: Readonly<ILeaf>;
    readonly colors: Readonly<Record<Colored, string>>;
  }

  /** How each kind is drawn. */
  export const FORMS: Readonly<Record<Kind, IForm>> = TREE_FORMS;

  /**
   * The parameters: the kind, the source, and any free dimension, inside its band
   * where the source is published.
   */
  export type IParams = AutoMovieArchetypeDetail.IOptions & Partial<Record<TreeDimension, number>> & {
    readonly location?: IAutoMovieCompilerLocation;
    readonly kind: Kind;
    readonly id?: string;

    /** Where its dimensions come from; `published` when absent. */
    readonly source?: Source;

    /**
     * The species, where it is another than the kind's. It replaces the kind's
     * biomass equations; the kind still gives the drawn form that `form` leaves
     * out.
     */
    readonly species?: ISpecies;

    /** What differs from the colors of its form, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** What differs from the kind's entry in {@link FORMS}. */
    readonly form?: {
      readonly [Key in keyof IForm]?: Readonly<Partial<IForm[Key]>>;
    };
  } & (IBare | IBranches);

  /** A tree without lower branches. */
  export interface IBare {
    /** Absent or 0: the tree has no lower branches. */
    readonly branches?: 0;
  }

  /** Staged limb geometry in metres, with strength supplied by the author. */
  export interface IBranches extends Record<BranchDimension, number> {
    /** Whole count of lower branches. */
    readonly branches: number;
    /** Turn per branch in degrees. */
    readonly divergence: number;
    /** Seat centre from the trunk surface in metres. */
    readonly seatOut: number;
    /** Bending strength at the branch root in pascals. */
    readonly rupture: number;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Record<TreeDimension, IAutoMovieModelBand<IAutoMovieModelDeclaration.IExpression<never>>>>>
  > = TREE_BANDS;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** The sizes of a tree that is one part; the units are those of {@link UNITS}. */
  export interface IPartParams
    extends Readonly<Partial<Record<TreeDimension, PartMeasure>>> {
    /** `whiteOak` when absent. */
    readonly kind?: Kind;

    /**
     * Green mass above the ground without the lower branches, kilograms; by
     * {@link JENKINS} when absent.
     */
    readonly massKg?: PartMeasure;

    /**
     * Whole count of lower branches; none when absent.
     *
     * @type uint32
     */
    readonly branches?: number;

    /** Width of the spreading roots and proportions of the drawn crown. */
    readonly form?: {
      readonly root?: { readonly spread?: IAutoMovieModelDeclaration.IExpression<never> };
      readonly wood?: Pick<IWood, "width">;
      readonly leaf?: Partial<Pick<ILeaf, "length" | "width" | "pitch">>;
    };

    /** Estimated 2.2 when absent. */
    readonly branchHeight?: PartMeasure;

    /** Estimated 0.6 when absent. */
    readonly branchGap?: PartMeasure;

    /** Estimated 2.4 when absent. */
    readonly branchLength?: PartMeasure;

    /** Estimated 0.14 when absent. */
    readonly branchDiameter?: PartMeasure;

    /** Root bending strength in pascals. Without it the branch and seat load limits are unknown. */
    readonly rupture?: PartMeasure;

    /** Degrees that a branch gives up or down where it leaves the trunk, estimated 18 when absent. */
    readonly branchBend?: PartMeasure;

    /** Turn from each branch to the next, degrees; the golden angle, 137.5, when absent. */
    readonly divergence?: number;

    /** Seat centre from the trunk surface, metres; estimated 0.5 when absent. */
    readonly seatOut?: PartMeasure;

    /** Material of the trunk and the branches. */
    readonly material?: string;

    /** What differs from the colors of its kind in {@link FORMS}, as `#rrggbb`. */
    readonly colors?: Readonly<Partial<Record<Colored, string>>>;

    /** Surface of the trunk in high detail. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
  }

  /**
   * Declare a tree as one part that stands on its `base`.
   *
   * A size without a figure is the middle of its band. The trunk, the crown collider, their
   * masses and contact positions follow {@link create}. With `rupture`, each branch
   * and seat reports the load it bears at its own distance from the trunk.
   * The lower branches weigh what their green wood does, over `massKg`. Each gives on its hinge
   * `branch<k>Bend`, positive down, and the first of them points toward `+Z`. The port
   * `branch<k>Tip` is its end and `crownTop` the tree's.
   *
   * @param params The kind, the branches and the sizes.
   */
  export function part(params?: IPartParams): IAutoMoviePartAssembly {
    return declareTreePart(params);
  }
}
