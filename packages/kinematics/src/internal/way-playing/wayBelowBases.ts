import type {
  AutoMovieCompilerSide,
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IRootCurves } from "../curve-writing/IRootCurves";
import { fitMotion } from "../curve-writing/fitMotion";
import { tellAt } from "../finding-placing/tellAt";
import type { IMoving } from "../frame-moving/IMoving";
import { WORLD } from "../frame-moving/WORLD";
import { frameMotion } from "../frame-moving/frameMotion";
import { relativeMotion } from "../frame-moving/relativeMotion";
import { bendsOf } from "../frame-owners/bendsOf";
import { bodiesBelow } from "../frame-owners/bodiesBelow";
import type { ITimed } from "../leg-solving/ITimed";
import { carryRoots } from "../root-carrying/carryRoots";
import { linkFrame } from "../staging-reporting/linkFrame";

/**
 * Lead the root of one body as if it had no base, in the world and over its whole life.
 *
 * Its ways, its holders and its rests follow each other as they are played. So where its holder
 * changes, or where it is let go, this is still one way, and a base lies on it all the time.
 *
 * @param laid The bodies whose bases are laid, one entry for each over its whole time, with its
 *   root in the world. A body that is not among them counts without its bases.
 */
export function wayBelowBases(
  timed: ITimed,
  body: number,
  laid: readonly IAutoMovieResolvedPieces[],
): IAutoMovieStagingResult<IAutoMovieResolvedPieces> {
  const { passes, staging } = timed;
  const known: ReadonlyMap<number, IAutoMovieResolvedPieces> = new Map(
    laid.map((one) => [one.body, one]),
  );
  // A set takes what is added while it is walked, so the walk ends at what nothing leads.
  const bodies: Set<number> = new Set([body]);
  for (const one of bodies)
    for (const other of bodiesBelow(timed, one)) bodies.add(other);

  const own: ITimed = {
    ...timed,
    staging: {
      ...staging,
      statements: staging.statements.map((one): IAutoMovieResolvedStatement => {
        const { statement } = one;
        const [based] = one.bodies;
        return statement.type === "base" && (based === body || !known.has(based!))
          ? { ...one, statement: { ...statement, root: undefined } }
          : one;
      }),
    },
  };
  const carried: ReturnType<typeof carryRoots> = carryRoots(
    own,
    [...bodies].map(
      (one) => (one === body ? undefined : known.get(one)) ?? resting(timed, one),
    ),
    [],
  );
  if (!carried.success) return carried;
  const { pieces } = carried.value;

  const entries: readonly IAutoMovieResolvedPieces[] = pieces.filter(
    (one) => one.body === body,
  );
  const whole: IAutoMovieResolvedPieces = resting(timed, body);
  const [first] = entries;
  if (entries.length === 1 && first!.holder === -1)
    return { success: true, value: { ...whole, place: first!.place, attitude: first!.attitude } };
  const curves: IAutoMovieStagingResult<IRootCurves> = fitMotion({
    interval: whole.interval,
    bends: bendsOf(own.staging, pieces, [body]),
    read: (second: number, side: AutoMovieCompilerSide) => {
      const placed: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
        own,
        pieces,
        [linkFrame(body, 0)],
        second,
        side,
      );
      return placed.success
        ? { success: true, value: relativeMotion(WORLD, placed.value[0]!) }
        : placed;
    },
    tolerance: staging.staging.tolerance,
    name: `The root of ${staging.bodies[body]!.id}`,
    tell: tellAt(passes, ["bodies", body]),
  });
  return curves.success
    ? { success: true, value: { ...whole, ...curves.value } }
    : curves;
}

/** A body over its whole time with every joint where it begins, and with no place of its root. */
function resting(
  { staging, schedule: { seconds } }: ITimed,
  body: number,
): IAutoMovieResolvedPieces {
  const { rig, start, from, to } = staging.bodies[body]!;
  const interval: IAutoMovieMotionInterval = {
    start: seconds[from]!,
    end: seconds[to]!,
  };
  return {
    body,
    interval,
    holder: -1,
    place: null,
    attitude: null,
    coordinates: rig.coordinates.map(() => null),
    still: start?.values ?? Float64Array.from(rig.coordinates, ({ rest }) => rest),
  };
}
