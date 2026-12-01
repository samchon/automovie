import { AutoMovieEngineChain } from "@automovie/engine";
import type {
  IAutoMovieChain,
  IAutoMovieComposition,
  IAutoMovieMotionHumanMutual,
  IAutoMovieMotionHumanPlaying,
} from "@automovie/interface";

import { AutoMovieMotionHumanChainCore } from "./AutoMovieMotionHumanChainCore";

/**
 * One performer's acts in order, each a template function handed to `play`.
 * The chain is immutable: every call returns a new one.
 *
 *   const take = AutoMovieMotionHumanChain.subject("alice")
 *     .play({ name: "walk", template: AutoMovieMotionHumanGait.walk, params: { to } })
 *     .play({ name: "sit", template: AutoMovieMotionHumanEveryday.sit, params: { on: "chair" } });
 *
 * Modeled on three.js `AnimationMixer.clipAction(clip)`: what plays is handed
 * over where it plays, never looked up by name.
 */
export class AutoMovieMotionHumanChain extends AutoMovieMotionHumanChainCore {
  /**
   * An empty chain of one performer.
   *
   * @param subject The performer's id.
   * @returns The chain.
   */
  public static subject(subject: string): AutoMovieMotionHumanChain {
    return new AutoMovieMotionHumanChain(subject, {
      type: "sequence",
      parts: [],
    });
  }

  /**
   * Join several performers' chains by an act they do together: every role
   * plays its part once all the chains have ended.
   *
   * @param mutual The act: its roles and each role's playing.
   * @param cast Each role's chain.
   * @param params The act's parameters.
   * @param anchor A name other acts sync to; role `r`'s part is anchored
   *   `<anchor>.<r>`. None when absent.
   * @returns The joined chain.
   * @throws {Error} When one person takes two roles.
   */
  public static mutual<Params extends object, Role extends string>(
    mutual: IAutoMovieMotionHumanMutual<Params, Role>,
    cast: Readonly<Record<Role, AutoMovieMotionHumanChainCore>>,
    params: Params,
    anchor?: string,
  ): IAutoMovieChain {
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
            const act: IAutoMovieMotionHumanPlaying = mutual.act(
              role,
              params,
              subjects,
              anchor,
            );
            return AutoMovieMotionHumanChain.subject(subjects[role]).play(
              anchor === undefined
                ? act
                : { ...act, anchor: `${anchor}.${role}` },
            ).node;
          }),
        },
      ],
    });
  }
}
