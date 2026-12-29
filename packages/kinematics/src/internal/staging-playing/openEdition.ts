import { AutoMovieKinematicsFindingPlacing } from "../../services/AutoMovieKinematicsFindingPlacing";
import { AutoMovieKinematicsStagingNaming } from "../../services/AutoMovieKinematicsStagingNaming";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import type { IBegunLeg } from "./IBegunLeg";
import type { IEditionLeg } from "./IEditionLeg";
import type { IFinished } from "./IFinished";
import type { IKeptLeg } from "./IKeptLeg";
import { cutFinished } from "./cutFinished";
import { joinFinished } from "./joinFinished";
import { numbersBetween } from "./numbersBetween";
import { preparePlaces } from "./preparePlaces";
import { renumberFinished } from "./renumberFinished";
import { sameBodies } from "./sameBodies";

/**
 * Tell which bodies begin anew in a leg when the same leg of another edition of the staging was played before.
 *
 * A body that both editions have moved in the same way up to the end of this leg takes what the leg gave it
 * there, with what was said of it. Findings attributed to kept bodies are relocated into the new declaration
 * paths so warnings do not force unchanged bodies to re-solve; any finding that cannot be relocated cleanly
 * reopens its bodies. All others begin as if there had been no other edition. The movement is tested as a
 * whole, so what the test of the other one found is left out.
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
  const numbers = numbersBetween(before.timed.staging, staging);
  const beforePlaces = before.behind.told.length > 0
    ? preparePlaces(before.timed.staging)
    : undefined;
  const relocated = new Map<AutoMovieKinematicsStepPlaying.ITold, AutoMovieKinematicsStepPlaying.ITold>();
  const unmapped: string[] = [];
  for (const item of before.behind.told) {
    const nextSegments = relocateSegments(
      item.finding.segments,
      before.timed.staging,
      staging,
      numbers,
      beforePlaces!,
    );
    if (nextSegments === null) {
      unmapped.push(...item.bodies);
    } else {
      relocated.set(
        item,
        nextSegments === item.finding.segments
          ? item
          : { ...item, finding: { ...item.finding, segments: nextSegments } },
      );
    }
  }
  const others: readonly string[] = staging.bodies.flatMap(({ id }, body) =>
    (alike === null || alike.has(id)) && opened.bodies.has(body) === before.begun.has(id)
      ? []
      : [id],
  );
  const initialOpen: readonly string[] = [...before.open, ...others, ...unmapped];
  let same: ReadonlySet<number> = sameBodies(before.timed, timed, initialOpen);
  let now: ReadonlySet<string> = new Set(
    Array.from(same, (body) => staging.bodies[body]!.id),
  );
  const mixed: string[] = [];
  for (const item of before.behind.told) {
    let anyKept = false;
    let anyOpen = false;
    for (const id of item.bodies) {
      if (now.has(id)) anyKept = true;
      else anyOpen = true;
    }
    if (anyKept && anyOpen) mixed.push(...item.bodies);
  }
  if (mixed.length > 0) {
    same = sameBodies(before.timed, timed, [...initialOpen, ...mixed]);
    now = new Set(Array.from(same, (body) => staging.bodies[body]!.id));
  }
  const kept: ReadonlySet<number> = new Set(
    [...opened.bodies].filter((body) => same.has(body)),
  );
  if (kept.size === 0) return { opened, behind: null, undone: [], alike: now };

  const isKept = (statement: number): boolean => reads.statements[statement]!.changes.some(
    (body) => kept.has(body),
  );
  const keptTold: readonly AutoMovieKinematicsStepPlaying.ITold[] =
    before.behind.told.flatMap((item) =>
      item.bodies.length > 0 && item.bodies.every((id) => now.has(id))
        ? [relocated.get(item)!]
        : [],
    );
  const finished: IFinished = renumberFinished(
    before.behind,
    numbers,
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
      told: keptTold,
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

function relocateSegments(
  segments: readonly (string | number)[],
  beforeStaging: AutoMovieKinematicsStepPlaying.ITimed["staging"],
  afterStaging: AutoMovieKinematicsStepPlaying.ITimed["staging"],
  numbers: AutoMovieKinematicsStepPlaying.IReadingNumbers,
  beforePlaces: ReturnType<typeof preparePlaces>,
): readonly (string | number)[] | null {
  if (segments[0] === "bodies" && typeof segments[1] === "number") {
    const oldBody = beforeStaging.staging.bodies[segments[1]];
    if (oldBody === undefined) return null;
    const newIndex: number = afterStaging.staging.bodies.findIndex(
      ({ id }) => id === oldBody.id,
    );
    if (newIndex < 0) return null;
    return newIndex === segments[1]
      ? segments
      : ["bodies", newIndex, ...segments.slice(2)];
  }
  if (segments[0] === "statements") {
    const spoken: readonly number[] = beforePlaces(segments);
    let bestOld: number = -1;
    let bestPrefix: readonly (string | number)[] = [];
    for (let i: number = 0; i < spoken.length; ++i) {
      const candidate: number = spoken[i]!;
      const prefix = AutoMovieKinematicsFindingPlacing.locateStatement(
        beforeStaging.staging.statements,
        beforeStaging.statements[candidate]!.address,
      );
      if (
        prefix.length > bestPrefix.length &&
        prefix.every((step, index) => segments[index] === step)
      ) {
        bestOld = candidate;
        bestPrefix = prefix;
      }
    }
    if (bestOld < 0) return null;
    const newStatement: number = numbers.statements[bestOld] ?? -1;
    if (newStatement < 0) return null;
    const newPrefix = AutoMovieKinematicsFindingPlacing.locateStatement(
      afterStaging.staging.statements,
      afterStaging.statements[newStatement]!.address,
    );
    if (newPrefix.length === 0) return null;
    if (
      newPrefix.length === bestPrefix.length &&
      newPrefix.every((step, index) => step === bestPrefix[index])
    )
      return segments;
    return [...newPrefix, ...segments.slice(bestPrefix.length)];
  }
  return null;
}
