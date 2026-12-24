import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Which bones of a drawn figure do more than carry their part, so that a
 * drawing looks for none by its name. A figure may lack any of them.
 */
export interface IHumanFigureParts {
  /** The bone whose compression a pose states, pressed from its front. */
  readonly pressed: string;

  /** The bone whose part carries the face and the hair. */
  readonly head: string;

  /** The bones that turn with the gaze. */
  readonly eyes: { readonly left: string; readonly right: string };

  /**
   * Where the nose and the mouth lie on the surface of the head: the directions
   * from its centre, of any length but zero, in its frame at rest.
   */
  readonly sites: {
    readonly nose: IAutoMovieVector3;
    readonly mouth: IAutoMovieVector3;
  };
}
