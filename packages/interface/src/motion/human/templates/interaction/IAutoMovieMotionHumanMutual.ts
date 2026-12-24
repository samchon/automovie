import type { AutoMovieMotionHumanActionKey } from "../../action/AutoMovieMotionHumanActionKey";

/**
 * A shared action such as a handshake, a handover or a lift. It names the
 * cast's roles and chooses the ordinary action each role performs.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanMutual<
  Params = object,
  Role extends string = string,
> {
  /** The mutual action's name. */
  name: string;

  /** The roles, in the order their actions are placed. */
  roles: readonly Role[];

  /**
   * The action a role performs for the shared parameters and cast.
   *
   * @param role The performer’s role.
   * @param params The shared parameters.
   * @param cast Who performs each role, by subject id.
   * @param anchor The joined action's optional anchor. A role's action uses
   *   `${anchor}.${role}` so one role can name another's events.
   */
  act(
    role: Role,
    params: Params,
    cast: Readonly<Record<Role, string>>,
    anchor?: string,
  ): IAutoMovieMotionHumanMutual.IAct;
}

/** Result of selecting one mutual role's action. */
export namespace IAutoMovieMotionHumanMutual {
  /** The selected ordinary action and its parameters. */
  export interface IAct {
    /** The selected action's key. */
    name: AutoMovieMotionHumanActionKey;

    /** The selected action's parameters. */
    params: object;
  }
}
