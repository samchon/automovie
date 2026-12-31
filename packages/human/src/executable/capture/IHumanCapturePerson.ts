import type { IAutoMovieHumanError, IAutoMovieHumanParameters } from "@automovie/interface";

/** One person whom the capture subjects draw. */
export interface IHumanCapturePerson {
  /**
   * Name of the same body without skin finish, hair, brows and lashes. A person
   * without any names itself. Both share one prepared skin, so a picture pair
   * differs in the appearance alone.
   */
  readonly shape: string;

  readonly parameters: Readonly<IAutoMovieHumanParameters>;

  /** Admission findings belong to the commission, even when two requests share a skin. */
  readonly findings?: readonly IAutoMovieHumanError[];
}
