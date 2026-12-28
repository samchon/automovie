import { AutoMovieKinematicsStagingNaming } from "../../services/AutoMovieKinematicsStagingNaming";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import type { IBegunLeg } from "./IBegunLeg";
import type { IEditionLeg } from "./IEditionLeg";
import type { IFinished } from "./IFinished";
import type { IKeptLeg } from "./IKeptLeg";
import { cutFinished } from "./cutFinished";
import { joinFinished } from "./joinFinished";
import { numbersBetween } from "./numbersBetween";
import { renumberFinished } from "./renumberFinished";
import { sameBodies } from "./sameBodies";

/**
 * Tell which bodies begin anew in a leg when the same leg of another edition of the staging was played before.
 *
 * A body that both editions have moved in the same way up to the end of this leg takes what the leg gave it
 * there, with what was said of it. All others begin as if there had been no other edition. The
 * movement is tested as a whole, so what the test of the other one found is left out.
 *
 * @param before The leg of the other edition.
 * @param timed The plan of this edition, with its rigs as they are declared.
 * @param begun The leg as it begins without another edition.
 * @param alike Ids of the bodies that the legs before have moved in the same way, or `null` for all.
 */
export function openEdition(
  before: IEditionLeg,
  timed: AutoMovieKinematicsStepPlaying.ITimed,
  { opened, front }: IBegunLeg,
  alike: ReadonlySet<string> | null,
): IKeptLeg {
  const { staging, reads, schedule } = timed;
  const others: readonly string[] = staging.bodies.flatMap(({ id }, body) =>
    (alike === null || alike.has(id)) && opened.bodies.has(body) === before.begun.has(id)
      ? []
      : [id],
  );
  const same: ReadonlySet<number> = sameBodies(before.timed, timed, [
    ...before.open,
    ...others,
  ]);
  const now: ReadonlySet<string> = new Set(
    Array.from(same, (body) => staging.bodies[body]!.id),
  );
  const kept: ReadonlySet<number> = new Set(
    [...opened.bodies].filter((body) => same.has(body)),
  );
  if (kept.size === 0) return { opened, behind: null, undone: [], alike: now };

  const isKept = (statement: number): boolean => reads.statements[statement]!.changes.some(
    (body) => kept.has(body),
  );
  const finished: IFinished = renumberFinished(
    before.behind,
    numbersBetween(before.timed.staging, staging),
    schedule.phases,
  );
  const behind: IFinished = cutFinished(
    {
      ...finished,
      held: finished.held.filter(({ statement }) => isKept(statement)),
      rounds: finished.rounds.filter(({ bodies }) =>
        bodies.some((id) => now.has(id)),
      ),
      assumed: finished.assumed.filter(({ statement }) => isKept(statement)),
      loose: [],
      untested: [],
      violations: [],
      told: [],
    },
    timed,
    new Set([...staging.bodies.keys()].filter((body) => !kept.has(body))),
    -Infinity,
  );
  const { movement } = front === null
    ? behind
    : joinFinished({
        front,
        behind,
        timed,
        bodies: kept,
        second: before.second,
      });
  /** What was found for each contact, by its address: by the other edition where a body keeps its movement. */
  const choose = <Found>(
    earlier: ReadonlyMap<string, Found> | undefined,
    own: ReadonlyMap<string, Found> | undefined,
  ): ReadonlyMap<string, Found> =>
    new Map(
      staging.statements.flatMap(({ address }, statement) => {
        const name: string = AutoMovieKinematicsStagingNaming.nameAddress(
          address,
        );
        const found: Found | undefined = (isKept(statement) ? own : earlier)?.get(
          name,
        );
        return found === undefined ? [] : [[name, found] as const];
      }),
    );
  return {
    opened: {
      ...opened,
      bodies: new Set([...opened.bodies].filter((body) => !kept.has(body))),
      finished: {
        ...movement,
        rests: choose(front?.movement.rests, behind.movement.rests),
        sunk: choose(front?.movement.sunk, behind.movement.sunk),
      },
    },
    behind,
    undone: [...before.undone].filter((id) => now.has(id)),
    alike: now,
  };
}
