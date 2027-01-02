import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { AutoMovieKinematicsHolderReading } from "../../services/AutoMovieKinematicsHolderReading";
import { holdOf } from "../contact-resting/holdOf";
import { rigidFrameLink } from "../way-playing/rigidFrameLink";
import type { IPlacedUnknown } from "./IPlacedUnknown";
import { placedByDeclarations } from "./placedByDeclarations";
import { placedLock } from "./placedLock";
import { statementInterval } from "./statementInterval";

/**
 * List every root and coordinate that the declarations decide, so that no correction moves it.
 *
 * A root is decided on a fixed body, by a base that states it, by a path of a frame on its
 * link, and by a relation that gives its own link the whole place. The movement of its mass decides
 * it too, but only a movement tells when there is one. A contact at the end of open joints decides no
 * root. A coordinate is decided when
 * its bounds are equal, while it is locked, while a path gives its rate, and while a base
 * does not let it go. A base lets go what its correction names, or all without a list, and
 * its stated root only where the correction says so.
 *
 * @param roots Number of the root of each body.
 * @param held What holds each body in each phase.
 */
export function placedUnknowns(
  { staging, schedule }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule">,
  roots: Int32Array,
  held: IAutoMovieStagingResult<readonly AutoMovieKinematicsHolderReading.IHeld[]>,
): IAutoMovieStagingResult<readonly IPlacedUnknown[]> {
  const always: IAutoMovieMotionInterval = { start: -Infinity, end: Infinity };
  const placed: IPlacedUnknown[] = [];
  const add = (
    unknown: number,
    interval: IAutoMovieMotionInterval,
    holder?: number,
  ): void => {
    placed.push(
      holder === undefined
        ? { unknown, interval }
        : { unknown, interval, holder },
    );
  };
  const coordinate = (body: number, number: number): number => roots[body]! + 1 + number;
  for (const [body, { fixed, rig }] of staging.bodies.entries()) {
    if (fixed) add(roots[body]!, always);
    for (const [number, { least, most }] of rig.coordinates.entries())
      if (least === most) add(coordinate(body, number), always);
  }

  for (const one of staging.statements) {
    const { statement } = one;
    if (statement.type !== "lock" || statement.while !== undefined) continue;
    const interval = statementInterval(one, schedule);
    if (interval !== null)
      placedLock({ staging, schedule }, roots, one, interval, (row) => placed.push(row));
  }
  placedByDeclarations({ staging, schedule }, (body, part, interval) =>
    add(part === null ? roots[body]! : coordinate(body, part), interval));

  if (!held.success) return held;
  for (const { body, phase, holder } of held.value) {
    if (holder < 0 || !holdsWholePlace(staging, holder)) continue;
    const interval = schedule.phases[phase]!.interval;
    const own = staging.statements[holder]!.frames
      .slice(0, 2)
      .map((frame: IAutoMovieResolvedFrame) => rigidFrameLink(frame, schedule.seconds, interval.start))
      .find((link) => link !== null && link.body === body);
    const stiff: boolean = staging.bodies[body]!.rig.coordinates.every(
      ({ least, most }): boolean => least === most,
    );
    if (stiff || (own !== undefined && own !== null && own.link === 0))
      add(roots[body]!, interval, holder);
  }
  return { success: true, value: placed };
}

/** Whether a relation holds all six directions so it decides a root's whole place. */
function holdsWholePlace(
  staging: AutoMovieKinematicsBaseChecking.IProps["staging"],
  relation: number,
): boolean {
  const { statement } = staging.statements[relation]!;
  if (
    statement.type !== "relation" ||
    (statement.meet !== "frames" && statement.meet !== "surfaces")
  )
    return false;
  const hold: ReturnType<typeof holdOf> = holdOf(staging, relation);
  return AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES.every((name) => {
    const direction = hold[name];
    return (
      direction === undefined ||
      direction.type === "held" ||
      direction.type === "kept"
    );
  });
}
