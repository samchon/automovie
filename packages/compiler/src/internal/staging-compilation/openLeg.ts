import {
  type AutoMovieKinematicsLooseStopping,
  AutoMovieKinematicsStagingNaming,
  type AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";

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
 * Things that are run together begin together. When others run together from there on, all of them
 * begin anew, because a run knows only its own things.
 *
 * @param props.before The same movement at the end of the leg before, or `null` at the begin of the staging.
 * @param props.requests Loose things that are run together in the new plan.
 */
export function openLeg(props: {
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
    numbersBetween(before.timed.staging, staging),
    schedule.phases,
  );
  const idsOf = (bodies: Int32Array): readonly string[] => Array.from(
    bodies,
    (body) => staging.bodies[body]!.id,
  );
  const running = finished.loose.filter(
    ({ runs }) => runs.length > 0 && second < runs.at(-1)!.interval.end,
  );
  const asked = requests.filter(({ to }) => second < schedule.seconds[to]!);
  const names: readonly string[] = asked.map((one) => AutoMovieKinematicsStagingNaming.nameLoose(staging, one));
  const locks: ReadonlySet<string> = new Set(
    leg.locks.filter((one) => one.second === second).map(({ lock }) => lock),
  );
  const ids: ReadonlySet<string> = changedBodies({
    before: before.timed,
    after: timed,
    second,
    tracked: movedTracks(before.timed, timed, second),
    begun: [
      ...before.open,
      ...running.filter(({ members }) => !names.includes(members)).flatMap((
        { bodies },
      ) => idsOf(bodies)),
      ...asked.filter((_, index) => !running.some(({ members }) => members === names[index])).flatMap((
        one,
      ) => idsOf(AutoMovieKinematicsStagingNaming.bodiesOfRequest(one))),
      ...(leg.ties?.changes ?? []).flatMap((one) => (one.second === second
        ? [one.body]
        : [])),
      // An impact that no relation follows on changes both sides, whatever is stated of them.
      ...(timed.touches ?? []).flatMap(({ second: at, relation, a, b }) => (at === second && relation === -1
        ? [a, b].map(({ body }) => staging.bodies[body]!).filter(({ fixed, rig }) => !fixed || rig.coordinates.length > 0).map(({ id }) => id)
        : [])),
      ...staging.statements.flatMap(({ address }, number) => (locks.has(AutoMovieKinematicsStagingNaming.nameAddress(address)) ? idsOf(reads.statements[number]!.changes) : [])),
    ],
    together: [
      ...running.map(({ bodies }) => idsOf(bodies)),
      ...asked.map((one) => idsOf(AutoMovieKinematicsStagingNaming.bodiesOfRequest(one))),
    ],
  });
  const bodies: ReadonlySet<number> = new Set(
    [...staging.bodies.entries()].flatMap(([body, { id }]) => (ids.has(id)
      ? [body]
      : [])),
  );
  const front: IFinished = cutFinished(finished, timed, bodies, second);
  return {
    opened: {
      moment: leg.by === null ? 0 : AutoMovieKinematicsStagingNaming.nameMoments(staging).indexOf(leg.by),
      bodies,
      state: before.state,
      finished: front.movement,
      loose: front.loose,
    },
    front,
  };
}
