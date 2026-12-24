import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { createBowArchetype } from "../../internal/archery-geometry/createBowArchetype";
import { type AutoMovieArchetypeBow } from "./AutoMovieArchetypeBow";

/** Declares a crossbow with its stock, string and trigger. */
export namespace AutoMovieArchetypeStageStockBowProp {
  /**
   * A crossbow: a bow across the end of a stock, spanned by a crank or by hand
   * with a foot in its stirrup, and let go by its trigger.
   *
   * The two halves of the bow follow the string.
   *
   * @param params The scene id, how it is spanned and any size.
   * @param seed Resolves omitted settings.
   * @returns The display model declaration and its joint and contact references.
   */
  export function create(
    params: AutoMovieArchetypeStageStockBowProp.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStageStockBowProp.Affordance,
    AutoMovieArchetypeStageStockBowProp.Dimension
  > {
    return createBowArchetype({ ...params, kind: "crossbow" }, seed);
  }

  /**
   * The dimensions this producer draws or derives, in metres unless the draw
   * records kilograms.
   */
  export type Dimension = AutoMovieArchetypeBow.Dimension;

  /**
   * The bows' shared affordance ids, documented on
   * `AutoMovieArchetypeBow.Affordance`, as a crossbow builds them:
   *
   * - `grip`: the stock contact beside the trigger, held by the shooting hand.
   * - `trigger`: the trigger under the stock.
   * - `foreEnd`: the supporting hand's contact under the fore-end.
   * - `butt`: the stock's end, set against the shoulder or cheek.
   * - `rail`: the fixed forward-facing presentation mark along the top.
   * - `stirrup`: the tread of the ring ahead of the fore-end, its `+Y` back along
   *   `-Z`, where a foot through the ring holds the bow down while it is
   *   spanned.
   * - `crank`: the cranequin's crank, which the string follows as it is wound.
   * - `string`, `nock`: the string's nocking point, drawn back along `+Z`, and
   *   the point on it where a bolt's nock sits, riding `string`.
   * - `rest`: where the bolt's shaft lies.
   * - `upperLimb`, `lowerLimb`: the bow halves toward `+X` and `-X`, turning
   *   about the bow's centre as the string is drawn.
   */
  export type Affordance =
    | "butt"
    | "crank"
    | "foreEnd"
    | "grip"
    | "lowerLimb"
    | "nock"
    | "rail"
    | "rest"
    | "stirrup"
    | "string"
    | "trigger"
    | "upperLimb";

  /**
   * The model's scene id, spanning mechanism and build, and overrides of the
   * bow's length, depth, brace and mass.
   */
  export type IParams = Pick<
    Extract<AutoMovieArchetypeBow.IParams, { kind: "crossbow" }>,
    "location" | "sizes" | "build" | "colors" | "triggerTravel" | "spanning" | "id" | "length" | "depth" | "brace" | "mass"
  >;
}
