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
import { boundMotion } from "../frame-moving/boundMotion";
import { frameMotion } from "../frame-moving/frameMotion";
import { relativeMotion } from "../frame-moving/relativeMotion";
import { frameBends } from "../frame-owners/frameBends";
import { openFit } from "../least-work/openFit";
import type { ITimed } from "../leg-solving/ITimed";
import { requestedInstants } from "../leg-solving/requestedInstants";
import { carryRoots } from "../root-carrying/carryRoots";
import { linkFrame } from "../staging-reporting/linkFrame";

/**
 * Lead the root of one body as if it had no base, in the world and over its whole life.
 *
 * Its ways, its holders and its rests follow each other as they are played. So where its holder
 * changes, or where it is let go, this is still one way, and a base lies on it all the time.
 *
 * @param bodies The body and the transitive set of its holders and reference bodies.
 * @param known The bodies whose bases are laid, one entry for each over its whole time, with its
 *   root in the world. A body that is not among them counts without its bases.
 */
export function wayBelowBases(
  timed: ITimed,
  body: number,
  bodies: ReadonlySet<number>,
  known: ReadonlyMap<number, IAutoMovieResolvedPieces>,
): IAutoMovieStagingResult<IAutoMovieResolvedPieces> {
  const { passes, staging } = timed;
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
  const { pieces, sections } = carried.value;
  const { id } = staging.bodies[body]!;
  const tell: ReturnType<typeof tellAt> = tellAt(passes, ["bodies", body]);
  // The final movement tells its own roots. This way lies below the bases alone, so nobody else tells of it.
  for (const { section, root: { open } } of sections)
    if (section.body === body && open !== undefined)
      tell(openFit(
        `the root of ${id} below its bases`,
        staging.staging.tolerance.distance,
        open.start,
        open.end,
        "AutoMovieKinematicsStepPlaying.play",
      ));

  const entries: readonly IAutoMovieResolvedPieces[] = pieces.filter(
    (one) => one.body === body,
  );
  const whole: IAutoMovieResolvedPieces = resting(timed, body);
  const [first] = entries;
  if (entries.length === 1 && first!.holder === -1)
    return { success: true, value: { ...whole, place: first!.place, attitude: first!.attitude } };
  const root: ReturnType<typeof linkFrame> = linkFrame(body, 0);
  const bounds: ReturnType<typeof boundMotion> = boundMotion(own, pieces, root);
  const curves: IAutoMovieStagingResult<IRootCurves> = fitMotion({
    interval: whole.interval,
    bends: [
      ...frameBends(own.staging, own.schedule.seconds, pieces, [root], whole.interval, []),
      ...bounds?.knots ?? [],
      ...requestedInstants(passes),
    ],
    ...(bounds === null ? {} : { bound: bounds.bound }),
    read: (second: number, side: AutoMovieCompilerSide) => {
      const placed: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
        own,
        pieces,
        [root],
        second,
        side,
      );
      return placed.success
        ? {
            success: true,
            value: relativeMotion(WORLD, placed.value[0]!),
            ...(placed.warnings?.length ? { warnings: placed.warnings } : {}),
          }
        : placed;
    },
    tolerance: staging.staging.tolerance,
    name: `The root of ${id}`,
    tell,
  });
  return curves.success
    ? {
        success: true,
        value: { ...whole, ...curves.value },
        ...(curves.warnings?.length ? { warnings: curves.warnings } : {}),
      }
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
