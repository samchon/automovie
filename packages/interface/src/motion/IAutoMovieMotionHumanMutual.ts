import type { AutoMovieMotionHumanActionKey } from "./AutoMovieMotionHumanActionKey";
import type { IAutoMovieMotionHumanHandshake } from "./IAutoMovieMotionHumanHandshake";
import type { IAutoMovieMotionHumanHighFive } from "./IAutoMovieMotionHumanHighFive";
import type { IAutoMovieMotionHumanHandoverAction } from "./IAutoMovieMotionHumanHandoverAction";
import type { IAutoMovieMotionHumanKiss } from "./IAutoMovieMotionHumanKiss";
import type { IAutoMovieMotionHumanCatchObject } from "./IAutoMovieMotionHumanCatchObject";
import type { IAutoMovieMotionHumanThrowObjectParams } from "./IAutoMovieMotionHumanThrowObjectParams";

/**
 * A mutual action: one thing two or more people do together, such as a
 * handshake, a handover or a lift, stated once for all of them.
 *
 * It names the roles and says which action each role performs for the shared
 * parameters and the cast. The roles' actions are ordinary laws that read one
 * meeting record, so the contact is planned once from where every role stands
 * and no role chases another. `AutoMovieMotionHumanChain.mutual` joins the cast's chains
 * through it.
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
   * The action one role performs.
   *
   * @param role The role.
   * @param params The shared parameters.
   * @param cast Who performs each role, by subject id.
   * @param anchor The joined action's anchor, when the author gave one: each
   *   role's action is anchored `${anchor}.${role}`, so a role can name
   *   another's instants (a catch reads its throw). Absent when the author gave
   *   none.
   * @returns The action's name and its own parameters.
   */
  act(
    role: Role,
    params: Params,
    cast: Readonly<Record<Role, string>>,
    anchor?: string,
  ): IAutoMovieMotionHumanMutual.IAct;
}

/**
 * Contracts used by AutoMovieMotionHumanChain.mutual, AutoMovieMotionHumanMutual.handshake,
 * AutoMovieMotionHumanMutual.highFive, AutoMovieMotionHumanMutual.handOver.
 */
export namespace IAutoMovieMotionHumanMutual {
  /** One role's action. */
  export interface IAct {
    /** The action: a vocabulary name or a registered one. */
    name: AutoMovieMotionHumanActionKey;

    /** Its parameters. */
    params: object;
  }

  /** The roles of a handshake: the first partner and the other. */
  export type HandshakeRole = "one" | "other";

  /**
   * A handshake's parameters: those of `handshake` without the `partner`, which
   * the cast names.
   */
  export type IHandshakeParams = Omit<
    IAutoMovieMotionHumanHandshake.IParams,
    "partner"
  >;

  /** The roles of a high five: the first partner and the other. */
  export type HighFiveRole = "one" | "other";

  /**
   * A high five's parameters: those of `highFive` without the `partner`, which
   * the cast names.
   */
  export type IHighFiveParams = Omit<
    IAutoMovieMotionHumanHighFive.IParams,
    "partner"
  >;

  /** The roles of a hand-over: the giver and the receiver. */
  export type HandOverRole = "giver" | "receiver";

  /**
   * A hand-over's parameters: those of `handOver` without the receiver `to`,
   * which the cast names.
   */
  export type IHandOverParams = Omit<
    IAutoMovieMotionHumanHandoverAction.IParams,
    "to"
  >;

  /** The roles of a kiss: the kisser and the kissed. */
  export type KissRole = "kisser" | "kissed";

  /**
   * A kiss's parameters: those of `kiss` without the `partner` and the
   * `handRole`, which the cast and the role set.
   */
  export type IKissParams = Omit<
    IAutoMovieMotionHumanKiss.IParams,
    "partner" | "handRole"
  >;

  /** The roles of a pass: the thrower and the catcher. */
  export type PassRole = "thrower" | "catcher";

  /**
   * A pass's parameters: the catch's, without the `partner` the anchor names,
   * and the throw's `style` and `manner`.
   */
  export type IPassParams = Omit<
    IAutoMovieMotionHumanCatchObject.IParams,
    "partner"
  > &
    Pick<IAutoMovieMotionHumanThrowObjectParams, "style" | "manner">;
}
