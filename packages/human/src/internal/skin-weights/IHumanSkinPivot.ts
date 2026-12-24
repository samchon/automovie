import type { IAutoMovieVector3 } from "@automovie/interface";

/** One of the joints that a bone of the skeleton moves together, such as one toe of a foot. */
export interface IHumanSkinPivot {
  /** Name of the joint, unlike that of any bone or helper. */
  readonly bone: string;

  /** The bone of the skeleton that moves it. */
  readonly carrier: string;

  /** The bone of the skeleton that carries it at rest. */
  readonly parent: string;

  /** Its way through the skin: its own place, those of the joints that follow it, and its tip, metres. */
  readonly path: readonly IAutoMovieVector3[];
}
