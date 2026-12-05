import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { TREE_BRANCHES } from "../internal/vegetation-geometry/TREE_BRANCHES";
import { TREE_CROWN } from "../internal/vegetation-geometry/TREE_CROWN";
import { TREE_FIR_MOISTURE } from "../internal/vegetation-geometry/TREE_FIR_MOISTURE";
import { TREE_LIVE_CROWN } from "../internal/vegetation-geometry/TREE_LIVE_CROWN";
import { TREE_MOISTURE } from "../internal/vegetation-geometry/TREE_MOISTURE";
import { TREE_SILVICS } from "../internal/vegetation-geometry/TREE_SILVICS";
import { TREE_WIND_RIVER } from "../internal/vegetation-geometry/TREE_WIND_RIVER";

import { createTreeArchetype } from "../internal/vegetation-geometry/createTreeArchetype";
import { branchCountTreeArchetype } from "../internal/vegetation-geometry/branchCountTreeArchetype";
import { cantileverTreeArchetype } from "../internal/vegetation-geometry/cantileverTreeArchetype";

/** Constructs the tree archetype from its recipe. */
export namespace AutoMovieArchetypeTree {
  /**
   * A standing tree: a mature white oak or an old-growth Douglas-fir.
   *
   * It stands on the ground at the origin, `+Y` up: a trunk of the drawn
   * diameter at breast height from the ground to its crown base, and above it
   * the crown, drawn as a ball as deep as the crown is tall, a construction
   * detail no act reads. `trunk` is the bole's `+Z` face at breast height,
   * facing out, where a person leans on it or hides behind it.
   *
   * Its mass is green aboveground biomass: Jenkins et al. 2003's dry biomass
   * for the kind's species group (hard maple/oak/hickory/beech, Douglas-fir)
   * from the drawn diameter at breast height, times one plus the drawn green
   * moisture content; their hardwood or softwood component ratios give the
   * trunk its stem wood and bark and the crown the rest, so the balance stands
   * where the wood is. It stands rooted in soil, which no measured pair covers,
   * so its body carries no friction.
   *
   * Asked for `branches`, it also draws that many lower branches, horizontal
   * rods from the trunk turned `DIVERGENCE` apart and `branchGap` apart in
   * height from `branchHeight`, published as `branch<k>` bars and `seat<k>`
   * astride seats with the load each bears before its root ruptures
   * (`cantilever` on the wood's `RUPTURE`), and the trunk as the `bole` bar.
   * Their mass share comes from the crown's by their wood volume against the
   * trunk's. Without branches the tree is drawn exactly as before.
   *
   * @param params The kind, the branch count and any dimension the author
   *   fixes.
   * @param seed Draws within each free dimension's band. Omit for midpoints.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   * @throws {RangeError} For a branch count that is not a whole number from 0
   *   to `MAX_BRANCHES`.
   */
  export function create(
    params: AutoMovieArchetypeTree.IParams,
    seed?: number,
  ): AutoMovieArchetype<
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
  export const KINDS: readonly Kind[] = ["whiteOak", "douglasFir"];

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
  export const JENKINS: Readonly<Record<Kind, IEquation>> = {
    whiteOak: {
      b0: -2.0127,
      b1: 2.4342,
      stemWood: [-0.3065, -5.424],
      stemBark: [-2.0129, -1.6805],
    },
    douglasFir: {
      b0: -2.2304,
      b1: 2.4435,
      stemWood: [-0.3737, -1.8055],
      stemBark: [-2.098, -1.1432],
    },
  };
  /**
   * Breast height, metres: the 4.5 ft the USDA Forest Service's FIA National
   * Core Field Guide (version 5.0, 2010, 5.9.2, p. 113) measures DBH at,
   * "initially attempt to measure DBH at 4.5 ft"
   * (https://ww2.arb.ca.gov/sites/default/files/cap-and-trade/protocols/usforest/references/fia_nationalcorefieldguide.pdf).
   */
  export const BREAST_HEIGHT: number = 4.5 * AutoMovieArchetypeUnits.FOOT;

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

  /** Every free dimension. */
  export type Dimension = TreeDimension | BranchDimension;

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    height: "m",
    dbh: "m",
    crownBase: "",
    moisture: "",
    branchHeight: "m",
    branchGap: "m",
    branchDiameter: "m",
    branchLength: "m",
  };

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Which tree. */
    kind: Kind;

    /** The model's id, unique in a scene; `tree` when absent. */
    id?: string;

    /**
     * How many lower branches to draw below the crown, a whole number from 0 to
     * `MAX_BRANCHES`; none when absent, and a branch dimension fixed then is
     * not read.
     */
    branches?: number;
  }

  /** The most lower branches a tree draws. */
  export const MAX_BRANCHES: number = 6;

  /**
   * The admitted branch count.
   *
   * @param value The count asked for.
   * @returns It, or 0 when absent.
   * @throws {RangeError} For a count that is not a whole number from 0 to
   *   `MAX_BRANCHES`.
   */
  export function branchCount(value: number | undefined): number {
    return branchCountTreeArchetype(value);
  }

  /**
   * The turn about the trunk from each branch to the next, degrees: the golden
   * angle of spiral phyllotaxis, provisional for a tree's lower limbs.
   */
  export const DIVERGENCE: number = 137.5;

  /**
   * How far out from the trunk face a branch's seat lies, metres (provisional:
   * the sitter's hips clear of the bole).
   */
  export const SEAT_OUT: number = 0.45;

  /**
   * Green wood's modulus of rupture in static bending, pascals: Wood Handbook,
   * FPL-GTR-190 (2010), Table 5-3a, green: oak, white, 57 MPa; Douglas-fir,
   * coast, 53 MPa (https://research.fs.usda.gov/download/treesearch/37428.pdf).
   * Stem wood's, applied to branches, so provisional.
   */
  export const RUPTURE: Readonly<Record<Kind, number>> = {
    whiteOak: 57e6,
    douglasFir: 53e6,
  };

  /**
   * The load a round cantilever bears at a distance from its root before its
   * root ruptures: the bending stress `32 F x / (pi d^3)` at the root set to
   * the modulus of rupture.
   *
   * @param rupture The modulus of rupture, pascals.
   * @param diameter The branch's diameter, metres.
   * @param distance The load's distance from the trunk face, metres.
   * @returns The load, newtons.
   */
  export function cantilever(
    rupture: number,
    diameter: number,
    distance: number,
  ): number {
    return cantileverTreeArchetype(rupture, diameter, distance);
  }

  /**
   * Each branch dimension's band, provisional: no forestry source states a
   * climbable tree's lower limbs, so the bands stage one, the lowest branch
   * from a standing reach to beyond a jump's.
   */
  export const BRANCH_BANDS: Readonly<
    Record<BranchDimension, IAutoMovieArchetypeBand>
  > = {
    branchHeight: AutoMovieArchetypeBand.of(
      "m",
      1.4,
      3.2,
      TREE_BRANCHES,
      true,
    ),
    branchGap: AutoMovieArchetypeBand.of(
      "m",
      0.6,
      0.9,
      TREE_BRANCHES,
      true,
    ),
    branchDiameter: AutoMovieArchetypeBand.of(
      "m",
      0.1,
      0.18,
      TREE_BRANCHES,
      true,
    ),
    branchLength: AutoMovieArchetypeBand.of(
      "m",
      1.5,
      2.5,
      TREE_BRANCHES,
      true,
    ),
  };

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Record<TreeDimension, IAutoMovieArchetypeBand>>>
  > = {
    whiteOak: {
      height: AutoMovieArchetypeBand.metres(
        24,
        30,
        TREE_SILVICS,
      ),
      dbh: AutoMovieArchetypeBand.metres(
        0.91,
        1.22,
        TREE_SILVICS,
      ),
      crownBase: AutoMovieArchetypeBand.of(
        "",
        0.5,
        0.6,
        TREE_CROWN,
        true,
      ),
      moisture: AutoMovieArchetypeBand.of(
        "",
        0.64,
        0.78,
        TREE_MOISTURE,
      ),
    },
    douglasFir: {
      height: AutoMovieArchetypeBand.metres(
        50.8,
        61.6,
        TREE_WIND_RIVER,
      ),
      dbh: AutoMovieArchetypeBand.metres(
        0.871,
        1.535,
        TREE_WIND_RIVER,
      ),
      crownBase: AutoMovieArchetypeBand.of(
        "",
        1 - 0.64,
        1 - 0.45,
        TREE_LIVE_CROWN,
      ),
      moisture: AutoMovieArchetypeBand.of(
        "",
        0.37,
        1.15,
        TREE_FIR_MOISTURE,
      ),
    },
  };
}
