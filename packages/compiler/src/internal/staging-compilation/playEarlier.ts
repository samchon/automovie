import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { IBegunLeg } from "./IBegunLeg";
import type { IEndedLeg } from "./IEndedLeg";
import type { IFinished } from "./IFinished";
import type { IHappened } from "./IHappened";
import type { ILegAsked } from "./ILegAsked";
import type { IPasses } from "./IPasses";
import type { IStepsBegin } from "./IStepsBegin";
import type { IWorld } from "./IWorld";
import type { IWorlds } from "./IWorlds";
import { addressKey } from "./addressKey";
import { carryTouches } from "./carryTouches";
import { endWorld } from "./endWorld";
import { joinWorld } from "./joinWorld";
import { openLeg } from "./openLeg";
import { passesAside } from "./passesAside";
import { playSteps } from "./playSteps";
import { playTouched } from "./playTouched";
import { unopened } from "./unopened";
import { worldName } from "./worldName";
import { writeMovement } from "./writeMovement";

/**
 * Play a movement that lacks some statements through all legs before the present one.
 *
 * Until now nobody has asked for it, as when a choice has taken a group whose frames leave something
 * out. It has the seconds and the decisions of the declared movement, and at each begin of a leg it
 * goes on from its own state and its own touches. A movement that it reads frames from itself is played alike.
 *
 * @param silent What is left out, by `addressKey`.
 * @returns It in the numbers of the leg before the present one.
 */
export function playEarlier(
  asked: Pick<ILegAsked, "passes" | "earlier">,
  silent: ReadonlySet<string>,
): IAutoMovieStagingResult<IWorld> {
  const known: Map<string, IAutoMovieStagingResult<IWorld>> = new Map();
  return worldAt(silent, asked.earlier.length - 1);

  /** The movement through a leg and all before it. */
  function worldAt(
    names: ReadonlySet<string>,
    index: number,
  ): IAutoMovieStagingResult<IWorld> {
    const key: string = `${index}/${worldName(asked.earlier[index]!.timed.staging, numbersOf(names, index))}`;
    const before: IAutoMovieStagingResult<IWorld> | undefined = known.get(key);
    if (before !== undefined) return before;
    const answer: IAutoMovieStagingResult<IWorld> = play(names, index);
    known.set(key, answer);
    return answer;
  }

  function play(
    names: ReadonlySet<string>,
    index: number,
  ): IAutoMovieStagingResult<IWorld> {
    const { leg, timed: declared } = asked.earlier[index]!;
    const numbers: ReadonlySet<number> = numbersOf(names, index);
    const passes: IPasses = passesAside(
      asked.passes,
      `/leg/${leg.by ?? "begin"}`,
    );
    // Each round with other touches begins anew, and the last one counts.
    let begun: IBegunLeg | null = null;
    const begin: IStepsBegin = beginOf(names, index, (one) => (begun = one));
    const happened: IAutoMovieStagingResult<IHappened> = begin.happened(
      declared.staging,
    );
    if (!happened.success) return happened;
    // What it asks for itself has touches of its own, so it is the same in every round.
    const others: IWorlds["played"] = new Map();
    const world: IAutoMovieStagingResult<IWorld> = playTouched({
      declared,
      passes: passesAside(passes, `/without/${worldName(declared.staging, numbers)}`),
      silent: numbers,
      happened: happened.value,
      play: (timed) => {
        const played: ReturnType<typeof playSteps> = playSteps(
          timed, { durations: [], limits: new Map(), wanted: [], counts: new Map() }, null, { passes, silent: numbers, played: others, begin },
        );
        if (!played.success) return played;
        // Without a way to set times nothing is asked again.
        return played.value.type === "played" ? { success: true, value: played.value } : unopened(leg.second);
      },
    });
    if (!world.success) return world;
    const { movement, loose }: IFinished = joinWorld(
      world.value,
      begun,
      leg.second,
    );
    return { success: true, value: { ...world.value, movement, loose } };
  }

  /** From where it goes on in a leg: from its own end in the one before. */
  function beginOf(
    names: ReadonlySet<string>,
    index: number,
    keep: (begun: IBegunLeg) => void,
  ): IStepsBegin {
    const { leg, timed: { staging } } = asked.earlier[index]!;
    return {
      happened: (to) => {
        const { second } = leg;
        if (index === 0)
          return { success: true, value: { second, touches: [] } };
        const world: IAutoMovieStagingResult<IWorld> = worldAt(names, index - 1);
        if (!world.success) return world;
        const { touches, timed: { staging: from } } = world.value;
        return {
          success: true,
          value: {
            second,
            touches: carryTouches({ touches, from, to, second }),
          },
        };
      },
      open: (timed) => {
        let ended: IEndedLeg | null = null;
        if (index > 0) {
          const world: IAutoMovieStagingResult<IWorld> = worldAt(
            names,
            index - 1,
          );
          if (!world.success) return world;
          ended = endWorld(world.value, null, leg.second, -Infinity, asked.earlier[index - 1]!.leg.by, (
            at,
            movement,
            loose,
            end,
          ) => writeMovement(at, movement, { part: "", loose, end }));
        }
        const begun: IBegunLeg | null = openLeg({
          before: ended,
          timed,
          requests: timed.requests,
          leg,
        });
        if (begun === null) return unopened(leg.second);
        keep(begun);
        return { success: true, value: begun.opened };
      },
      ends: () => Infinity,
      beside: (numbers) =>
        beginOf(
          new Set(
            Array.from(numbers, (number) =>
              addressKey(staging.statements[number]!.address),
            ),
          ),
          index,
          () => undefined,
        ),
    };
  }

  /** The numbers of what is left out, as far as the reading of a leg has it. */
  function numbersOf(
    names: ReadonlySet<string>,
    index: number,
  ): ReadonlySet<number> {
    const { statements } = asked.earlier[index]!.timed.staging;
    return new Set(
      statements.flatMap(
        ({ address }, number) => (names.has(addressKey(address)) ? [number] : []),
      ),
    );
  }
}
