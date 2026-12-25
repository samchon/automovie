import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { ownersOfFrame } from "../frame-owners/ownersOfFrame";
import { releasesAt } from "../joint-keeping/releasesAt";
import type { ITimed } from "../leg-solving/ITimed";
import type { ILooseRequest } from "../loose-running/ILooseRequest";
import { isOnLoose } from "../loose-running/isOnLoose";
import { isWeighed } from "../mass-leading/isWeighed";
import { overlapInTime } from "../schedule-setting/overlapInTime";
import { isRootAsked } from "./isRootAsked";
import { rootSections } from "./rootSections";

/**
 * List the times in which the root of a body moves by itself, for each body in order of time.
 *
 * It does where only something loose holds it: a part that moves by itself, or another such body.
 * It also does behind its last hold, when nothing asks for its place any more. A body that is
 * thrown to somewhere is not among them, because its flight follows from where it shall arrive.
 * And it does while a change releases all of the body, whatever is stated for it then.
 *
 * Joints that something leads go on in it as they are led, and its common mass follows its own
 * mechanics. A body that weighs nothing stays with what leads it.
 */
export function freeSpans(timed: ITimed): readonly ILooseRequest.IMember[] {
  const { staging, schedule: { phases, seconds }, holders, rolling } = timed;
  const able: readonly boolean[] = staging.bodies.map(
    ({ fixed, rig }) => !fixed && isWeighed(rig),
  );
  const ruled: readonly { readonly body: number; readonly interval: IAutoMovieMotionInterval }[] = [
    ...rootSections(timed, true).filter(({ by }) => by === "base" || typeof by === "object"),
    ...rolling.led,
  ];
  const free: ReadonlySet<number>[] = phases.map(({ interval }, phase) => {
    const own = holders.filter((held) => {
      if (held.phase !== phase || !able[held.body]) return false;
      return !ruled.some(({ body, interval: other }) => body === held.body && overlapInTime(other, interval));
    });
    const group: Set<number> = new Set(
      [...staging.bodies.keys()].filter(
        (body) =>
          able[body] &&
          releasesAt(timed, body, interval).some(
            ({ joints }) => joints === undefined,
          ),
      ),
    );
    for (const { body, relations } of own) {
      const end: number = seconds[staging.bodies[body]!.to]!;
      const isLast: boolean =
        relations.length === 0 && holders.every((held) => held.body !== body || held.phase <= phase || held.relations.length === 0);
      if (
        isLast && !isRootAsked(timed, body, { start: interval.start, end }, -1)
      )
        group.add(body);
    }
    // Every round adds what hangs on the bodies before it.
    for (let size: number = -1; size !== group.size; ) {
      size = group.size;
      for (const { body, relations } of own) {
        if (
          group.has(body) || relations.length === 0 || isRootAsked(timed, body, interval, -1)
        )
          continue;
        if (
          relations.every((relation) => isLooselyHeld(staging.statements[relation]!, body, group))
        )
          group.add(body);
      }
    }
    return group;
  });

  return [...staging.bodies.keys()].flatMap((
    body,
  ): readonly ILooseRequest.IMember[] => {
    const spans: { from: number; to: number; last: number }[] = [];
    for (const [phase, { from, to }] of phases.entries()) {
      if (!free[phase]!.has(body)) continue;
      const before = spans.at(-1);
      if (before !== undefined && before.last === phase - 1)
        [before.to, before.last] = [to, phase];
      else spans.push({ from, to, last: phase });
    }
    return spans.map(({ from, to }) => ({ part: { body, link: null, loose: null }, from, to }));
  });
}

/** Whether the other side of a relation is loose itself. */
function isLooselyHeld(
  { frames }: IAutoMovieResolvedStatement,
  body: number,
  free: ReadonlySet<number>,
): boolean {
  const others = frames.slice(0, 2).filter(
    (frame) => !ownersOfFrame(frame).includes(body),
  );
  return others.every((frame) => {
    const owners: readonly number[] = ownersOfFrame(frame);
    return isOnLoose(frame) || (owners.length > 0 && owners.every((owner) => free.has(owner)));
  });
}
