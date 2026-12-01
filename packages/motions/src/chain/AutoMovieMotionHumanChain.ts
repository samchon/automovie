import { AutoMovieEngineChain } from "@automovie/engine";
import type {
  IAutoMovieChain,
  IAutoMovieComposition,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanHandoverAction,
  IAutoMovieMotionHumanHandshake,
  IAutoMovieMotionHumanMutual,
} from "@automovie/interface";

import { AutoMovieMotionHumanMutual } from "../actions/AutoMovieMotionHumanMutual";
import type { AutoMovieMotionHumanChainCore } from "./AutoMovieMotionHumanChainCore";
import { AutoMovieMotionHumanChainSport } from "./AutoMovieMotionHumanChainSport";

/**
 * The fluent authoring surface of one person's actions: one typed method per
 * action of the vocabulary, `act` for the same action by its name, `registered`
 * for a production's own law by its name, `until` to cut the last one, `sync`
 * to time it to another action or a cue, `over` to perform other actions on it
 * at once (`AutoMovieMotionHumanChainCore`), and `next` and `with` (from
 * `AutoMovieEngineChain`) to sequence and parallel whole chains, people with
 * people. Its statics start a chain (`subject`), give registered laws typed
 * methods (`extend`) and join people in a mutual action (`mutual`, and `pair`
 * for a handshake and a handover).
 *
 * ```ts
 * const a = AutoMovieMotionHumanChain.subject("a")
 *   .stand({ hold: 1 })
 *   .until({ type: "share", share: 0.5 })
 *   .stand();
 * new AutoMovieMotionHumanPerformance({
 *   seed: "film",
 *   performers,
 *   composition: a.node,
 * });
 * ```
 *
 * A chain is immutable; every method returns a new chain. The chain only names
 * actions and their parameters: bodies, places and skill belong to the
 * performance, which plans every action and refuses an undeclared cut with the
 * legal windows.
 *
 * The vocabulary methods are inherited in families (travel, posture, the hands,
 * striking, partners and objects, sport), each family a class of this one's
 * ancestry, so every action of `AutoMovieMotionHumanActionName` is a method
 * here and each takes its law's own parameter type.
 *
 * Which API to use:
 *
 * - Author scenes with this chain. Each method appends one action, and its
 *   `params` note links the parameter contract and states the units, the
 *   defaults and the refusals of its own fields.
 * - Use `act(name, params)` when the action's name is data, such as a name read
 *   from a screenplay. It checks the same parameter types.
 * - Use a family namespace, such as `AutoMovieMotionHumanGait` or
 *   `AutoMovieMotionHumanStrike`, to read what an action's law documents (its
 *   events, timing and limits), to spread a preset such as
 *   `AutoMovieMotionHumanStrike.JAB` into a method's parameters, or to take a
 *   law that is not built in and register it in the performance's `laws`. Call
 *   a registered law with `registered`, or give it a typed method with
 *   `extend`. A family namespace appends nothing by itself.
 * - `AutoMovieMotionHumanActions` is the table of built-in laws the performance
 *   dispatches through. Read it to list the built-in actions. A law's `plan`
 *   needs the context the performance builds for it, so do not call it
 *   directly.
 */
export class AutoMovieMotionHumanChain extends AutoMovieMotionHumanChainSport {
  /**
   * An empty chain of a person: no action until one is appended.
   *
   * @param subject The person.
   * @returns The chain.
   */
  public static subject(subject: string): AutoMovieMotionHumanChain {
    return new AutoMovieMotionHumanChain(subject, {
      type: "sequence",
      parts: [],
    });
  }

  /**
   * The chain with a typed method for each law a production registers: the
   * production's own actions are appended exactly like the vocabulary's.
   *
   * ```ts
   * const Chain = AutoMovieMotionHumanChain.extend({ salute });
   * Chain.subject("a").walk({ to }).salute({ hold: 1.5 }).stand();
   * new AutoMovieMotionHumanPerformance({
   *   seed,
   *   performers,
   *   laws: [salute],
   *   composition,
   * });
   * ```
   *
   * @param laws The registered laws, each under the name it carries.
   * @returns What starts a chain of the extended kind.
   * @throws {Error} When a key differs from its law's name, or names something
   *   the chain already has.
   */
  public static extend<
    Laws extends Readonly<
      Record<string, IAutoMovieMotionHumanActionLaw<never>>
    >,
  >(
    laws: Laws,
  ): AutoMovieMotionHumanChain.IExtension<Laws, AutoMovieMotionHumanChain> {
    class Extended extends AutoMovieMotionHumanChain {}
    for (const [key, law] of Object.entries(laws)) {
      if (key !== law.name)
        throw new Error(
          `The law named ${law.name} is registered as ${key}; register it under its own name`,
        );
      if (key in Extended.prototype)
        throw new Error(
          `The chain already has ${key}; register the law under a name of its own`,
        );

      // A method of an object literal, so it reads the chain it is called on.
      const methods: Record<
        string,
        (
          this: AutoMovieMotionHumanChain,
          params?: object,
          anchor?: string,
        ) => AutoMovieMotionHumanChain
      > = {
        [key](
          this: AutoMovieMotionHumanChain,
          params: object = {},
          anchor?: string,
        ): AutoMovieMotionHumanChain {
          return this.registered(law.name, params, anchor);
        },
      };
      Object.defineProperty(Extended.prototype, key, {
        value: methods[key],
        writable: false,
      });
    }
    return {
      subject: (
        subject: string,
      ): AutoMovieMotionHumanChain.Extended<Laws, AutoMovieMotionHumanChain> =>
        new Extended(subject, {
          type: "sequence",
          parts: [],
        }) as AutoMovieMotionHumanChain.Extended<
          Laws,
          AutoMovieMotionHumanChain
        >,
    };
  }

  /**
   * Join people's chains in a mutual action: one thing they do together, such
   * as a handshake, a handover or a lift.
   *
   * Every chain of the cast plays first, side by side, and then every role
   * performs its part of the mutual action at once, so each person's earlier
   * actions are placed before any role plans the meeting.
   * `AutoMovieMotionHumanMutual` holds the vocabulary's mutual actions; a
   * production states its own as an `IAutoMovieMotionHumanMutual` over its
   * registered laws.
   *
   * ```ts
   * AutoMovieMotionHumanChain.mutual(
   *   AutoMovieMotionHumanMutual.handOver,
   *   { giver: a, receiver: b },
   *   { prop: "cup", handle: "body" },
   * );
   * ```
   *
   * @param mutual The mutual action.
   * @param cast Each role's chain.
   * @param args The shared parameters, then an optional anchor: each role's
   *   action is anchored `anchor.role`.
   * @returns The joined composition.
   * @throws {Error} When one person is cast in two roles.
   */
  public static mutual<Params extends object, Role extends string>(
    mutual: IAutoMovieMotionHumanMutual<Params, Role>,
    cast: Readonly<Record<Role, AutoMovieMotionHumanChainCore>>,
    ...args: {} extends Params
      ? [params?: Params, anchor?: string]
      : [params: Params, anchor?: string]
  ): IAutoMovieChain {
    const [params, anchor]: readonly [Params?, string?] = args;
    const subjects: Record<Role, string> = Object.fromEntries(
      mutual.roles.map((role: Role): [Role, string] => [
        role,
        cast[role].subject,
      ]),
    ) as Record<Role, string>;
    if (new Set(Object.values(subjects)).size !== mutual.roles.length)
      throw new Error(
        `${mutual.name} casts one person in two roles: ${mutual.roles.map((role: Role): string => `${role} is ${subjects[role]}`).join(", ")}`,
      );
    return new AutoMovieEngineChain({
      type: "sequence",
      parts: [
        {
          type: "parallel",
          parts: mutual.roles.map(
            (role: Role): IAutoMovieComposition => cast[role].node,
          ),
        },
        {
          type: "parallel",
          parts: mutual.roles.map((role: Role): IAutoMovieComposition => {
            const act: IAutoMovieMotionHumanMutual.IAct = mutual.act(
              role,
              params ?? ({} as Params),
              subjects,
              anchor,
            );
            return AutoMovieMotionHumanChain.subject(subjects[role]).registered(
              act.name,
              act.params,
              anchor === undefined ? undefined : `${anchor}.${role}`,
            ).node;
          }),
        },
      ],
    });
  }

  /**
   * Two people's chains joined for a mutual action: `mutual` for the two that
   * every film has, a handshake and a handover.
   *
   * @param a One person's chain; the giver of a handover.
   * @param b The other's; the receiver.
   * @returns The mutual actions, each returning the joined composition.
   */
  public static pair(
    a: AutoMovieMotionHumanChain,
    b: AutoMovieMotionHumanChain,
  ): AutoMovieMotionHumanChain.IPair {
    return {
      handOver: (
        params: Omit<IAutoMovieMotionHumanHandoverAction.IParams, "to">,
      ): IAutoMovieChain =>
        AutoMovieMotionHumanChain.mutual(
          AutoMovieMotionHumanMutual.handOver,
          { giver: a, receiver: b },
          params,
        ),
      handshake: (
        params: Omit<IAutoMovieMotionHumanHandshake.IParams, "partner"> = {},
      ): IAutoMovieChain =>
        AutoMovieMotionHumanChain.mutual(
          AutoMovieMotionHumanMutual.handshake,
          { one: a, other: b },
          params,
        ),
    };
  }
}

/** The typing of chains extended with registered laws. */
export namespace AutoMovieMotionHumanChain {
  /**
   * Two people's chains joined for a mutual action (`pair`): each member
   * plans the action on both chains and returns the joined composition.
   */
  export interface IPair {
    /**
     * A handshake between the two: the first chain's person offers, the
     * second's responds (`AutoMovieMotionHumanMutual.handshake`).
     *
     * @param params The handshake's parameters but its partner, which the
     *   pair supplies; its defaults when absent.
     * @returns The joined composition.
     */
    handshake(
      params?: Omit<IAutoMovieMotionHumanHandshake.IParams, "partner">,
    ): IAutoMovieChain;

    /**
     * A handover from the first chain's person, the giver, to the second's,
     * the receiver (`AutoMovieMotionHumanMutual.handOver`).
     *
     * @param params The handover's parameters but its receiver, which the
     *   pair supplies.
     * @returns The joined composition.
     */
    handOver(
      params: Omit<IAutoMovieMotionHumanHandoverAction.IParams, "to">,
    ): IAutoMovieChain;
  }

  /** The parameters a law plans from. */
  export type Parameters<Law> = Law extends {
    /**
     * Planning capability whose action-context parameter is extracted by this
     * conditional type; it is not invoked by the type utility.
     */
    plan(
      context: IAutoMovieMotionHumanActionContext<infer P>,
    ): IAutoMovieMotionHumanActionPlan;
  }
    ? P
    : never;

  /** A chain with a typed method for each registered law. */
  export type Extended<
    Laws,
    Chain extends AutoMovieMotionHumanChain = AutoMovieMotionHumanChain,
  > = Chain & {
    [Key in keyof Laws]: (
      ...args: {} extends AutoMovieMotionHumanChain.Parameters<Laws[Key]>
        ? [
            params?: AutoMovieMotionHumanChain.Parameters<Laws[Key]>,
            anchor?: string,
          ]
        : [
            params: AutoMovieMotionHumanChain.Parameters<Laws[Key]>,
            anchor?: string,
          ]
    ) => AutoMovieMotionHumanChain.Extended<Laws, Chain>;
  };

  /** What starts a chain of an extended kind. */
  export interface IExtension<
    Laws,
    Chain extends AutoMovieMotionHumanChain = AutoMovieMotionHumanChain,
  > {
    /**
     * An empty chain of a person.
     *
     * @param subject The person.
     * @returns The chain.
     */
    subject(subject: string): AutoMovieMotionHumanChain.Extended<Laws, Chain>;
  }
}

