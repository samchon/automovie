import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeGroomingBrushData } from "../internal/animal-care-props/AutoMovieArchetypeGroomingBrushData";

import {
  createGroomingBrushArchetype,
} from "../internal/quadruped-anatomy/groomingBrushOperations";

/**
 * Constructs the grooming brush archetype from its recipe, with its types and
 * bands.
 */
export namespace AutoMovieArchetypeGroomingBrush {
  /**
   * A horse's body brush: a flat wooden back held in the palm and a block of
   * bristles under it.
   *
   * The brush lies with its back up and its bristles down, its length along
   * `+Z`. The hand holds it over its back, the palm facing down onto it, so the
   * bristles face the way the palm does: `grip` is the back's top, facing up,
   * and `face` is the bristles' working face, facing down. Its length, width
   * and bristle depth are drawn from the two body brushes read; its back
   * thickness and mass are authored.
   *
   * @param params Any dimension the author fixes, and the model's id.
   * @param seed The seed that draws each free dimension inside its band;
   *   absent, each takes its band's middle.
   * @returns The brush.
   * @throws {AutoMovieArchetypeRefusal} For a fixed dimension outside its band.
   */
  export function create(
    params: AutoMovieArchetypeGroomingBrush.IParams | undefined = undefined,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeGroomingBrush.Affordance,
    AutoMovieArchetypeGroomingBrush.Dimension
  > {
    return createGroomingBrushArchetype(params, seed);
  }
  /**
   * The contacts: `grip`, the back's top the palm lies on, facing up; `face`,
   * the bristles' working face, facing down.
   */
  export type Affordance = "grip" | "face";

  /**
   * The dimensions, metres: the brush's `length`, its `width` and its `bristle`
   * depth.
   */
  export type Dimension = "length" | "width" | "bristle";

  /** The parameters: any dimension fixed inside its band, and the model's id. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** The model's id, unique in a scene; `groomingBrush` when absent. */
    id?: string;
  }

  /** Each dimension's unit. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    width: "m",
    bristle: "m",
  };

  /** Each dimension's band, between the two brushes read. */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    length: AutoMovieArchetypeBand.metres(
      0.17,
      0.2,
      AutoMovieArchetypeGroomingBrushData.SOURCE,
    ),
    width: AutoMovieArchetypeBand.metres(
      0.08,
      0.085,
      AutoMovieArchetypeGroomingBrushData.SOURCE,
    ),
    bristle: AutoMovieArchetypeBand.metres(
      0.025,
      0.03,
      AutoMovieArchetypeGroomingBrushData.SOURCE,
    ),
  };
}
