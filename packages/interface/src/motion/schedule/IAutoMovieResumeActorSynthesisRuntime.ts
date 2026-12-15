import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieActorContext } from "./IAutoMovieActorContext";

/**
 * Data and callback contracts shared by the ResumeActorSynthesisRuntime
 * operations.
 */
export namespace IAutoMovieResumeActorSynthesisRuntime {
  /** One staged node: an actor, a set piece or a camera. */
  export interface IStaged {
    /** The node's id. */
    node: string;

    /** Where it is placed, world metres; null when it is not placed. */
    position: IAutoMovieVector3 | null;

    /** Its synthesis context; null when it is no actor. */
    context: IAutoMovieActorContext | null;
  }

  /**
   * The staged nodes of one action, resumed from a verified previous beat when
   * supplied, in staging order. Carried pose, facing, root position and gait
   * phase replace the staged values; horizontal speed below 1e-6 m/s keeps the
   * authored speed. Nested pose data are borrowed.
   */
  export type IResult = readonly IStaged[];
}
