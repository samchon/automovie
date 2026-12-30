import type { AutoMovieKinematicsLooseStopping } from "../../services/AutoMovieKinematicsLooseStopping";
import { AutoMovieKinematicsStagingNaming } from "../../services/AutoMovieKinematicsStagingNaming";
import type { AutoMovieKinematicsStepPlaying } from "../../services/AutoMovieKinematicsStepPlaying";
import type { IBegunLeg } from "./IBegunLeg";
import type { IEndedLeg } from "./IEndedLeg";
import type { IFinished } from "./IFinished";
import { changedBodies } from "./changedBodies";
import { cutFinished } from "./cutFinished";
import { movedTracks } from "./movedTracks";
import { numbersBetween } from "./numbersBetween";
import { renumberFinished } from "./renumberFinished";

/**
 * Tell which bodies begin anew when a leg begins, and from what.
 *
 * A body begins anew when the new plan has it move otherwise behind the second than the one before.
 * So does one of which some work was left out, because it lay behind the end of that leg.
 * Things that are run together begin together, with what they push. When others run together from there
 * on, all of them begin anew, because a run knows only its own things. A body that such things only
 * could meet keeps its way, and they begin anew with it when that changes.
 *
 * @param props.before The same movement at the end of the leg before, or `null` at the begin of the staging.
 * @param props.requests Loose things that are run together in the new plan.
 */
export function openLeg(props: {
  readonly numbers?: {
    readonly forward: AutoMovieKinematicsStepPlaying.IReadingNumbers;
    readonly previous: Int32Array;
    readonly locked: readonly number[];
    readonly moment: number;
  };
  readonly before: IEndedLeg | null;
  readonly timed: AutoMovieKinematicsStepPlaying.ITimed;
  readonly requests: readonly AutoMovieKinematicsLooseStopping.ILooseRequest[];
  readonly leg: AutoMovieKinematicsStepPlaying.ILeg;
}): IBegunLeg {
  const { before, timed, requests, leg } = props;
  const { staging, schedule, reads } = timed;
  const { second } = leg;
  if (before === null)
    return { opened: { moment: 0, bodies: new Set(staging.bodies.keys()), state: null, finished: null, loose: [] }, front: null };
  const finished: IFinished = renumberFinished(
    before.finished,
    props.numbers?.forward ?? numbersBetween(before.timed.staging, staging),
    schedule.phases,
  );
  const idsOf = (bodies: Iterable<number>): readonly string[] => Array.from(
    bodies,
    (body) => staging.bodies[body]!.id,
  );
  const membersOf = (
    { members }: AutoMovieKinematicsLooseStopping.ILooseRequest,
  ): readonly string[] =>
    idsOf(members.map(({ part }) => part.body));
  /** What a run moves, and what it pushes behind the second. The way of the latter has counted that push. */
  const movedBy = (
    { bodies, runs }: AutoMovieKinematicsLooseStopping.ILooseCourse,
  ): readonly string[] => idsOf([
    ...bodies,
    ...runs.filter(({ interval }) => second < interval.end).flatMap((
      { loads },
    ) => loads.map((
      { body },
    ) => body)).filter(
      (body) => !staging.bodies[body]!.fixed,
    ),
  ]);
  const running = finished.loose.filter(
    ({ runs }) => runs.length > 0 && second < runs.at(-1)!.interval.end,
  );
  const asked = requests.filter(({ to }) => second < schedule.seconds[to]!);
  const names: readonly string[] = asked.map((one) =>
    AutoMovieKinematicsStagingNaming.nameLoose(staging, one),
  );
  const locked = props.numbers?.locked ?? (() => {
    const locks = new Set(leg.locks.filter((one) => one.second === second).map((
      { lock },
    ) => lock));
    return locks.size === 0 ? [] : staging.statements.flatMap((
      { address },
      number,
    ) =>
      locks.has(AutoMovieKinematicsStagingNaming.nameAddress(address)) ? [number] : []);
  })();
  const moved = running.map(movedBy);
  const requested = asked.map(membersOf);
  const wanted = new Set(names);
  const active = new Set(running.map(({ members }) => members));
  const ids: ReadonlySet<string> = changedBodies({
    previous: props.numbers?.previous,
    before: before.timed,
    after: timed,
    second,
    tracked: movedTracks(before.timed, timed, second),
    begun: [
      ...before.open,
      ...running.flatMap(({ members }, i) => wanted.has(members) ? [] : moved[i]!),
      ...asked.flatMap((_, i) => active.has(names[i]!) ? [] : requested[i]!),
      ...(leg.ties?.changes ?? []).flatMap((one) => (one.second === second
        ? [one.body]
        : [])),
      // An impact that no relation follows on changes both sides, whatever is stated of them.
      ...(timed.touches ?? []).flatMap(({ second: at, relation, a, b }) => (at === second && relation === -1
        ? [a, b].map(({ body }) => staging.bodies[body]!).filter((
          { fixed, rig },
        ) => !fixed || rig.coordinates.length > 0).map((
          { id },
        ) => id)
        : [])),
      ...locked.flatMap((number) => idsOf(reads.statements[number]!.changes)),
    ],
    together: [
      ...moved, ...requested,
      ...finished.rounds.filter(({ interval }) => interval.end > second).map(({ bodies }) => bodies),
    ],
    led: running.map(({ bodies, leaders }) => ({ bodies: idsOf(bodies), leaders: idsOf(leaders) })),
  });
  const bodies: ReadonlySet<number> = new Set(
    [...staging.bodies.entries()].flatMap(([body, { id }]) => (ids.has(id)
      ? [body]
      : [])),
  );
  const front: IFinished = cutFinished(finished, timed, bodies, second);
  return {
    opened: {
      moment: props.numbers?.moment ?? (leg.by === null ? 0 : AutoMovieKinematicsStagingNaming.nameMoments(staging).indexOf(leg.by)),
      bodies,
      state: before.state,
      finished: front.movement,
      loose: front.loose,
    },
    front,
  };
}
