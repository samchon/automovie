import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBinding,
} from "@automovie/interface";

/** One occurrence after its chance is decided and its defaults are replaced. */
export interface IHumanOccurrence<Phase extends string, Alias extends string> {
  /** The context, whose defaults every later length and operation reads. */
  readonly context: IAutoMovieMotionHumanActionContext;

  /** The inputs that play. */
  readonly binding: IAutoMovieMotionHumanBinding<Phase, Alias> | undefined;

  /** What the decisions publish: the rates read and the overrides, or their findings. */
  readonly parts: readonly IAutoMovieMotionHumanAuthoring.IPartOutcome[];
}
