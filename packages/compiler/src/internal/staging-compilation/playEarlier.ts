import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { IBegunLeg } from "./IBegunLeg";
import type { IEndedLeg } from "./IEndedLeg";
import type { IFinished } from "./IFinished";
import type { ILegAsked } from "./ILegAsked";
import type { IPasses } from "./IPasses";
import type { IStepsBegin } from "./IStepsBegin";
import type { ITimed } from "./ITimed";
import type { IWorld } from "./IWorld";
import { addressKey } from "./addressKey";
import { coursesOfLegs } from "./coursesOfLegs";
import { endWorld } from "./endWorld";
import { joinWorld } from "./joinWorld";
import { openLeg } from "./openLeg";
import { passesAside } from "./passesAside";
import { playSteps } from "./playSteps";
import { restageTimed } from "./restageTimed";
import { silenceStatements } from "./silenceStatements";
import { unopened } from "./unopened";
import { worldName } from "./worldName";
import { writeMovement } from "./writeMovement";

/**
 * Play a movement that lacks some statements through all legs before the present one.
 *
 * Until now nobody has asked for it, as when a choice has taken a group whose frames leave something
 * out. It has the seconds and the decisions of the declared movement, and at each begin of a leg it
 * goes on from its own state. A movement that it reads frames from itself is played alike.
 *
 * @param silent What is left out, by `addressKey`.
 * @returns It in the numbers of the leg before the present one.
 */
export function playEarlier(asked: Pick<ILegAsked, "passes" | "earlier">, silent: ReadonlySet<string>): IAutoMovieStagingResult<IWorld> {
  const known: Map<string, IAutoMovieStagingResult<IWorld>> = new Map();
  return worldAt(silent, asked.earlier.length - 1);

  /** The movement through a leg and all before it. */
  function worldAt(names: ReadonlySet<string>, index: number): IAutoMovieStagingResult<IWorld> {
    const key: string = `${index}/${worldName(asked.earlier[index]!.timed.staging, numbersOf(names, index))}`;
    const before: IAutoMovieStagingResult<IWorld> | undefined = known.get(key);
    if (before !== undefined) return before;
    const answer: IAutoMovieStagingResult<IWorld> = play(names, index);
    known.set(key, answer);
    return answer;
  }

  function play(names: ReadonlySet<string>, index: number): IAutoMovieStagingResult<IWorld> {
    const { leg, timed: declared } = asked.earlier[index]!;
    const numbers: ReadonlySet<number> = numbersOf(names, index);
    const passes: IPasses = passesAside(asked.passes, `/leg/${leg.by ?? "begin"}`);
    const timed: IAutoMovieStagingResult<ITimed> = restageTimed(
      { ...declared, passes: passesAside(passes, `/without/${worldName(declared.staging, numbers)}`), tracks: [] },
      silenceStatements(declared.staging, numbers),
    );
    if (!timed.success) return timed;
    let begun: IBegunLeg | null = null;
    const played: ReturnType<typeof playSteps> = playSteps(
      timed.value,
      { durations: [], limits: new Map(), wanted: [], counts: new Map() },
      null,
      { passes, silent: numbers, played: new Map(), begin: beginOf(names, index, (one) => (begun = one)) },
    );
    if (!played.success) return played;
    // Without a way to set times nothing is asked again.
    if (played.value.type !== "played") return unopened(leg.second);
    const world: IWorld = {
      timed: { ...timed.value, tracks: played.value.tracks }, movement: played.value.movement,
      loose: coursesOfLegs(timed.value, played.value.loose), requests: played.value.loose.map(({ request }) => request),
    };
    const { movement, loose }: IFinished = joinWorld(world, begun, leg.second);
    return { success: true, value: { ...world, movement, loose } };
  }

  /** From where it goes on in a leg: from its own end in the one before. */
  function beginOf(names: ReadonlySet<string>, index: number, keep: (begun: IBegunLeg) => void): IStepsBegin {
    const { leg, timed: { staging } } = asked.earlier[index]!;
    return {
      open: (timed) => {
        let ended: IEndedLeg | null = null;
        if (index > 0) {
          const world: IAutoMovieStagingResult<IWorld> = worldAt(names, index - 1);
          if (!world.success) return world;
          ended = endWorld(world.value, null, leg.second, -Infinity, asked.earlier[index - 1]!.leg.by, (at, movement, loose, end) => writeMovement(at, movement, { part: "", loose, end }));
        }
        const begun: IBegunLeg | null = openLeg({ before: ended, timed, requests: timed.requests, leg });
        if (begun === null) return unopened(leg.second);
        keep(begun);
        return { success: true, value: begun.opened };
      },
      ends: () => Infinity,
      beside: (numbers) => beginOf(new Set(Array.from(numbers, (number) => addressKey(staging.statements[number]!.address))), index, () => undefined),
    };
  }

  /** The numbers of what is left out, as far as the reading of a leg has it. */
  function numbersOf(names: ReadonlySet<string>, index: number): ReadonlySet<number> {
    const { statements } = asked.earlier[index]!.timed.staging;
    return new Set(statements.flatMap(({ address }, number) => (names.has(addressKey(address)) ? [number] : [])));
  }
}
