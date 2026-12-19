import type {
  IAutoMovieArchetypeError,
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
  IAutoMovieSweepSurface,
} from "@automovie/interface";

import type { IModelForm } from "./IModelForm";
import type { IModelMember } from "./IModelMember";
import type { ModelFormCache } from "./ModelFormCache";
import type { ModelTable } from "./ModelTable";
import type { IModelBend } from "./bends/IModelBend";

/** What the operations of one model read and write. */
export interface IModelContext {
  /** The declared model. */
  readonly declaration: IAutoMovieModelDeclaration;

  /** The parts, then the lines, by id; a part once left out is gone. */
  readonly members: Map<string, IModelMember>;

  /** The ids of the bars left out where their anchors meet. */
  readonly left: Set<string>;

  /**
   * What an anchor's `contact` names: the joints and sites by id, and of a ball
   * joint and a site that share one, the site.
   */
  readonly contacts: ReadonlyMap<
    string,
    IAutoMovieModelJoint | IAutoMovieModelSite
  >;

  /** The bars that bend, by part. Their hinges are joints of `declaration`. */
  readonly bends: ReadonlyMap<string, IModelBend>;

  /** Computed forms by the structure of their shape, shared with nested models. */
  readonly forms: ModelFormCache;

  /**
   * Surfaces compiled during this compilation by the form whose law made them.
   * This store dies with the context, so a shared form never retains one.
   */
  readonly surfaces: Map<IModelForm, IAutoMovieSweepSurface>;

  /**
   * How far the model's frame rises for each anchor whose hanging part stands on
   * the floor, metres, by its `stands`, so anchors naming one point share it.
   */
  readonly rises: ModelTable<number>;

  /** The factor of the length of each bar in a scaled chain, by part. */
  readonly scales: Map<string, number>;

  /** The findings so far. */
  readonly errors: IAutoMovieArchetypeError[];
}
