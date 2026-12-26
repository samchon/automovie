import type { IAutoMovieHumanParameters } from "@automovie/interface";

/** One person whom the capture subjects draw. */
export interface IHumanCapturePerson {
  /**
   * Name of the same body without skin finish, hair, brows and lashes. A person
   * without any names itself. Both share one prepared skin, so a picture pair
   * differs in the appearance alone.
   */
  readonly shape: string;

  readonly parameters: Readonly<IAutoMovieHumanParameters>;

  /**
   * Whether the measures are known to be an adult's, for a person whose parameters state no age.
   * A stated age always decides alone. Measures that a request brings never carry this.
   */
  readonly adult?: boolean;
}
