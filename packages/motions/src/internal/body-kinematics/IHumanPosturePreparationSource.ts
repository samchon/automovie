import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanResolveHumanPosture,
} from "@automovie/interface";

/**
 * The authoring a preparation solved and the solve itself.
 */
export interface IHumanPosturePreparationSource {
  /**
   * The body solved on.
   */
  readonly body: IAutoMovieMotionHumanBody;

  /**
   * The authoring, a value.
   */
  readonly raw: IAutoMovieMotionHumanPosture;

  /**
   * Its solve.
   */
  readonly solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded;

  /**
   * Whether the solve may be placed with a rigid motion of the authoring:
   * solved by a native reader, on free leg goals and direct joints alone
   * (`HumanPostureRaw.eligible`).
   */
  readonly placeable: boolean;
}
