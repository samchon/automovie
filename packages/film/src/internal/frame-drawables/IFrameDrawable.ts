import type {
  AutoMovieRenderMetric,
  IAutoMovieRenderDrawable,
} from "@automovie/interface";

import type { IFrameDrawableGap } from "./IFrameDrawableGap";

/**
 * One thing a frame draws outside the scene nodes and the instance sets.
 *
 * The mask reads who it is. The inventory also reads what it costs. Neither
 * looks at its kind.
 */
export interface IFrameDrawable extends Pick<
  IAutoMovieRenderDrawable,
  "id" | "kind" | "label" | "owner" | "nodes"
> {
  /** Editable place in the subject. */
  readonly source: string;

  /** Measure its greatest cost in any frame. The mask never calls it. */
  readonly measure: () => IFrameDrawable.IMeasure;
}
export namespace IFrameDrawable {
  export interface IMeasure {
    /** A metric that is left out is not its own, or is named by `gap`. */
    readonly costs: Partial<Readonly<Record<AutoMovieRenderMetric, number>>>;

    /** Bound materials, `null` for the default one. */
    readonly materials: readonly IMaterial[];

    /** Why some metrics have no number, or `null` when none is missing. */
    readonly gap: { readonly law: IFrameDrawableGap; readonly subject: string } | null;
  }

  export interface IMaterial {
    readonly material: string | null;
    /** Semantic id that is billed for it. */
    readonly owner: string;
    /** What binds it, in words. */
    readonly cited: string;
  }
}
