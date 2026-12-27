import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { scaled } from "../../internal/authored-measures/scaled";
import { PART_FRAMES } from "../../internal/part-templates/PART_FRAMES";
import { declareArticulatedPart } from "../../internal/part-templates/declareArticulatedPart";
import { declareSolidPart } from "../../internal/part-templates/declareSolidPart";
import { partFrame } from "../../internal/part-templates/partFrame";
import { partPort } from "../../internal/part-templates/partPort";
import { AutoMovieArchetypePart as Part } from "../core/AutoMovieArchetypePart";

import { dressModel } from "../../internal/detail-forms/dressModel";
import { PELL_COLORS } from "../../internal/stage-prop-geometry/PELL_COLORS";
import { PELL_DRESS } from "../../internal/stage-prop-geometry/PELL_DRESS";
import { PELL_REFERENCE } from "../../internal/stage-prop-geometry/PELL_REFERENCE";
import { PELL_UNITS } from "../../internal/stage-prop-geometry/PELL_UNITS";
import { createPellArchetype } from "../../internal/stage-prop-geometry/createPellArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Declares the upright post that a swordsman strikes in drill. */
export namespace AutoMovieArchetypePell {
  /**
   * A pell: the upright post a swordsman strikes in solo drill.
   *
   * The post stands on the ground at the origin, on four braced feet or let into
   * the ground, where `buried` of it lies below height zero. `target` is its `+Z` side, the
   * face a drill's cuts and thrusts are aimed at, as wide as the post and as
   * high; a site on it names a height, so a cut to the head and a cut to the
   * leg are two sites of one contact. `top` is the post's upper end.
   *
   * @param params Source location, authored dimensions and optional id.
   * @param seed Optional compiler seed.
   * @returns A model declaration for the compiler.
   */
  export function create(
    params: AutoMovieArchetypePell.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypePell.Affordance,
    AutoMovieArchetypePell.Dimension
  > {
    const { detail, ...own } = params;
    return dressModel(createPellArchetype(own, seed), detail, PELL_DRESS);
  }

  /**
   * The affordance ids:
   *
   * - `target`: the post's `+Z` side, facing the striker; its width is the post's
   *   thickness and its depth the post's height.
   * - `top`: the upper end, facing up.
   */
  export type Affordance = "target" | "top";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the post above the ground.
   * - `diameter`: the post's thickness.
   * - `mass`: of everything together, kilograms.
   * - `footSpan`, `footWidth`, `footHeight`: of a stand, across two opposite
   *   feet, and one foot's section.
   * - `braceHeight`, `braceWidth`: where the braces meet the post, and their
   *   square section.
   * - `buried`: of a post let into the ground, its length below it.
   */
  export type Dimension =
    | "height"
    | "diameter"
    | "mass"
    | "footSpan"
    | "footWidth"
    | "footHeight"
    | "braceHeight"
    | "braceWidth"
    | "buried";

  /**
   * What holds the post: a `stand` of four braced feet, or the `ground` it is
   * let into.
   */
  export type Footing = "stand" | "ground";

  /** What a size of either footing is where the author states none. */
  export const REFERENCE = {
    ...PELL_REFERENCE,
    height: 1.83,
    diameter: 0.2,
    mass: 43,
  } as const;

  /** Each dimension's unit. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    PELL_UNITS;

  /** Source location, author-supplied dimensions and optional id. */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Source position of the authored model declaration. */
    location?: IAutoMovieCompilerLocation;

    /** What holds the post, a stand when absent. */
    footing?: Footing;

    /** The model's id, unique in a scene; `pell` when absent. */
    id?: string;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;
  }

  /** What has a colour of its own. */
  export type Colored = "wood";

  /** The authored colours of a pell whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = PELL_COLORS;

  /** Scalar measurement or symbolic expression bound to an enclosing draw. */
  export type PartMeasure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** Pure declarative part parameters for a drill pell post. */
  export interface IPartParams {
    /** Footing kind: braced `"stand"` or `"ground"` burial; defaults to `"stand"`. */
    readonly footing?: Footing;

    /** Post height above ground in metres; defaults to `1.83`. */
    readonly height?: PartMeasure;

    /** Post diameter in metres; defaults to `0.2`. */
    readonly diameter?: PartMeasure;

    /** Stand foot span in metres when `footing` is `"stand"`; defaults to `0.9`. */
    readonly footSpan?: PartMeasure;

    /** Measured mass in kilograms; defaults to `43`. */
    readonly kg?: PartMeasure;

    /** Material; defaults to `"wood"`. */
    readonly material?: string;

    /** Explicit weight rule for the post. */
    readonly weight?: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Weight, string>;
  }

  /** Declare a pure reusable pell post exposing `target`, `top` and `rest` sites. */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    const footing: Footing = params.footing ?? "stand";
    const height: PartMeasure = params.height ?? 1.83;
    const diameter: PartMeasure = params.diameter ?? 0.2;
    const radius: PartMeasure = scaled(0.5, diameter);
    const material: string = params.material ?? "wood";

    const post: IAutoMoviePartLeaf = declareSolidPart({
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: radius, inner: 0 },
          { y: height, outer: radius, inner: 0 },
        ],
      },
      material,
      weight: params.weight ?? { type: "measured", kg: params.kg ?? 43 },
      ports: {
        base: partPort([0, 0, 0], "base"),
      },
      sites: {
        target: {
          frame: partFrame([0, scaled(0.5, height), radius], PART_FRAMES.Y_TO_POS_Z),
          surface: { type: "rectangle", width: diameter, depth: height },
          material,
        },
        top: {
          frame: partFrame([0, height, 0]),
          surface: { type: "round", radius },
          material,
        },
        rest: {
          frame: partFrame([0, 0, 0], PART_FRAMES.Y_TO_NEG_Y),
          surface: { type: "round", radius },
          material,
        },
      },
    });

    if (footing === "ground") {
      return declareArticulatedPart({
        base: "post",
        parts: { post },
        joins: {},
        ports: { base: Part.ref("post", "base") },
        sites: {
          target: Part.ref("post", "target"),
          top: Part.ref("post", "top"),
          rest: Part.ref("post", "rest"),
        },
      });
    }

    const footSpan: PartMeasure = params.footSpan ?? 0.9;
    const stand: IAutoMoviePartLeaf = declareSolidPart({
      shape: { type: "box", width: footSpan, height: 0.08, depth: footSpan },
      material,
      weight: { type: "allocated", share: 1 },
      ports: {
        base: partPort([0, -0.04, 0], "base"),
        socket: partPort([0, 0.04, 0], "support"),
      },
      sites: {
        rest: {
          frame: partFrame([0, -0.04, 0], PART_FRAMES.Y_TO_NEG_Y),
          surface: { type: "rectangle", width: footSpan, depth: footSpan },
          material,
        },
      },
    });

    return declareArticulatedPart({
      base: "stand",
      parts: { stand, post },
      joins: { mountPost: Part.fixed(Part.ref("stand", "socket"), Part.ref("post", "base")) },
      ports: { base: Part.ref("stand", "base") },
      sites: {
        target: Part.ref("post", "target"),
        top: Part.ref("post", "top"),
        rest: Part.ref("stand", "rest"),
      },
    });
  }
}
