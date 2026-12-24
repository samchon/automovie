import type {
  IAutoMovieAffordance,
  IAutoMovieJoint,
  IAutoMovieTransform,
} from "@automovie/interface";

/** A joint at rest in its model's space, the link of its parts. */
export interface ILoweredJoint {
  /** The joint's id, which its link takes. */
  readonly id: string;

  /** The affordance kind, or `ball`. */
  readonly kind: IAutoMovieAffordance["kind"] | "ball";

  /** The joint that carries it; the root link when absent. */
  readonly rides?: string | undefined;

  /** Its frame. */
  readonly frame: IAutoMovieTransform;

  /** How it moves. */
  readonly joint: IAutoMovieJoint;
}
