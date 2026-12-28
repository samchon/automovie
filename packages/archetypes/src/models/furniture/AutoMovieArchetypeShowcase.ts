import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { kindsOf } from "../../internal/authored-measures/kindsOf";
import { declareShowcasePart } from "../../internal/part-templates/furniture/declareShowcasePart";
import { SHOWCASE_COLORS } from "../../internal/storage-mechanisms/SHOWCASE_COLORS";
import { SHOWCASE_MODELS } from "../../internal/storage-mechanisms/SHOWCASE_MODELS";
import { SHOWCASE_REFERENCE } from "../../internal/storage-mechanisms/SHOWCASE_REFERENCE";
import { SHOWCASE_UNITS } from "../../internal/storage-mechanisms/SHOWCASE_UNITS";
import { createShowcaseArchetype } from "../../internal/storage-mechanisms/createShowcaseArchetype";
import type { AutoMovieArchetypeDetail } from "../core/AutoMovieArchetypeDetail";

/** Constructs a glass display counter that the clerk opens from behind. */
export namespace AutoMovieArchetypeShowcase {
  /**
   * Build a glass display case with shelves and two sliding panes.
   *
   * The case spans X, with the customer on `+Z` and the clerk on `-Z`. A
   * catalogue entry supplies the length and the mass together, and a
   * `specimen` takes both from its author.
   *
   * @example
   *   const counter = AutoMovieArchetypeShowcase.create({
   *     location,
   *     model: "specimen",
   *     length: 1.5,
   *     mass: 82,
   *     shelves: 3,
   *   });
   *
   * @param params The model, and optionally the object's ID, any size and the
   *   count of shelves. A size left out is that of `REFERENCE`.
   * @param seed Numeric seed for an omitted model. Without it an omitted model
   *   is reported.
   * @returns The admitted model or independent authored input findings.
   */
  export function create(
    params: AutoMovieArchetypeShowcase.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeShowcase.Affordance,
    AutoMovieArchetypeShowcase.Dimension
  > {
    return createShowcaseArchetype(params, seed);
  }

  /**
   * Econoco Full Vision display cases by catalogue id, or the author's own:
   *
   * - `PW/SC482`: the 48 in case.
   * - `PW/SC702`: the 70 in case.
   * - `specimen`: a case whose `length` and `mass` its author measured.
   */
  export type Model = keyof typeof SHOWCASE_MODELS | "specimen";

  /**
   * The sizes of a case, metres unless stated otherwise:
   *
   * - `length`, `height`, `depth`: the outside.
   * - `base`: the closed base's height.
   * - `post`: each side of a corner post.
   * - `glass`: the thickness of every pane and shelf.
   * - `shelfDepth`: the shelves from front to back.
   * - `overlap`: how far the two shut panes lap.
   * - `trackGap`: the room between the panes.
   * - `slotWidth`, `slotHeight`, `slotInset`: each pane's finger slot and its
   *   distance from the pane's outer edge.
   * - `mass`: the empty case, kilograms.
   */
  export type Dimension =
    | "length"
    | "height"
    | "depth"
    | "base"
    | "post"
    | "glass"
    | "shelfDepth"
    | "overlap"
    | "trackGap"
    | "slotWidth"
    | "slotHeight"
    | "slotInset"
    | "mass";

  /**
   * The parts that have a color of their own:
   *
   * - `base`: the closed base.
   * - `frame`: the four corner posts.
   * - `glass`: every pane and shelf.
   */
  export type Colored = "base" | "frame" | "glass";

  /** The authored colors of a showcase whose author states none. */
  export const COLORS: Readonly<Record<Colored, string>> = SHOWCASE_COLORS;

  /** The unit of each dimension. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    SHOWCASE_UNITS;

  /**
   * Recorded Econoco Full Vision length and mass pairs in SI units. The 48 inch
   * model weighs 170 pounds and the 70 inch model weighs 190 pounds.
   */
  export const MODELS: Readonly<
    Record<
      Exclude<Model, "specimen">,
      Readonly<Record<"length" | "mass", number>>
    >
  > = SHOWCASE_MODELS;

  /**
   * The sizes that no model fixes, until an author states others: the depth and
   * height of both Econoco cases, and estimates for the rest.
   */
  export const REFERENCE: Readonly<
    Record<Exclude<Dimension, "length" | "mass">, number>
  > = SHOWCASE_REFERENCE;

  /**
   * The affordance ids:
   *
   * - `top`: the counter's upper face.
   * - `edge`: its customer-side edge along model X.
   * - `inside`: the base's upper face inside, where goods lie.
   * - `shelf1` onward: the shelves from the lowest.
   * - `leftDoor`, `rightDoor`: the panes on `+X` and `-X`, each of which slides
   *   toward the other's side until they lap.
   * - `leftPull`, `rightPull`: the finger slot of each pane, on the clerk's
   *   side.
   */
  export type Affordance =
    | "top"
    | "edge"
    | "inside"
    | `shelf${number}`
    | "leftDoor"
    | "rightDoor"
    | "leftPull"
    | "rightPull";

  /** Source location, the model and what the author states otherwise. */
  export interface IParams
    extends
      Partial<Record<Dimension, number>>,
      AutoMovieArchetypeDetail.IOptions {
    /** Where the production declares this model. */
    readonly location?: IAutoMovieCompilerLocation;

    /**
     * Selects a recorded size and mass pair, or `specimen` for the author's.
     * Required without a seed.
     */
    model?: Model;

    /** What differs from {@link COLORS}, as `#rrggbb`. */
    colors?: Readonly<Partial<Record<Colored, string>>>;

    /**
     * Shelves over the base, which share its height evenly.
     *
     * @default 2
     */
    shelves?: number;

    /** Scene object ID, defaulting to `showcase`. */
    id?: string;
  }

  /**
   * The names a caller may choose from, by the parameter that takes them. A `specimen`,
   * of which the author states the sizes, is not among them.
   */
  export const CHOICES = {
    model: kindsOf<Exclude<Model, "specimen">>({
      "PW/SC482": true,
      "PW/SC702": true,
    }),
  } as const;

  /** What a showcase part is made to: a listed case and any size over those of {@link REFERENCE}. */
  export interface IPartParams
    extends Readonly<
      Partial<Record<Exclude<Dimension, "mass">, IAutoMovieModelDeclaration.IBind<number, string>>>
    > {
    /** The listed case, which gives the length and the mass. Default `PW/SC482`. */
    readonly model?: Exclude<Model, "specimen">;

    /** Shelves over the base, which share its height evenly. Default 2. */
    readonly shelves?: number;

    /** Mass of the empty case, kilograms. */
    readonly mass?: number;

    /** High-detail forms of single solids, keyed `<member>-<solid>`. */
    readonly drawings?: Readonly<Record<string, IAutoMoviePartLeaf["drawing"]>>;
  }

  /**
   * Declare a display case as a part whose controls, ports and sites carry the names of
   * {@link Affordance}. Its `base` port is on the floor under its middle.
   */
  export function part(params: IPartParams = {}): IAutoMoviePartAssembly {
    return declareShowcasePart(params);
  }
}
