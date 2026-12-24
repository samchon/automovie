import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerLocated,
  IAutoMovieMotionCourse,
  IAutoMovieMotionError,
  IAutoMovieMotionMovementOutput,
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionSpacingSteered,
  IAutoMovieMotionMoved as Moved,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { bindMovement } from "../bindMovement";
import { movementFinding } from "../movementFinding";
import type { IFlockObstacle } from "./IFlockObstacle";
import { prepareFlock } from "./prepareFlock";

export function bindFlock(
  occurrence: IAutoMovieMotionOccurrence,
  spacing: Context.IData<IAutoMovieMotionSpacingSteered>,
  bind: (
    course: Context.IData<IAutoMovieMotionCourse>,
    start?: number,
    end?: number,
  ) => ReturnType<typeof bindMovement>,
): IAutoMovieMotionMovementOutput {
  const errors: IAutoMovieCompilerLocated<IAutoMovieMotionError>[] = [];
  const { agents, repulsion, orientation = repulsion, attraction, speed, turn,
    vision, noise, lead = 0.5, floor = -Infinity, ceiling = Infinity, step = 0.1 } = spacing;
  function reject(axis: string, value: unknown, reason: string): void {
    errors.push(movementFinding(occurrence, "spacing." + axis, value, reason));
  }
  function centre(body: Moved.IBody): (t: number) => Vector {
    return (t) => (body.root?.(t) ?? body.pose(t).root).position;
  }
  if (!agents.length) reject("agents", 0, "Provide at least one agent.");
  for (const [i, { at, velocity }] of agents.entries()) {
    const length: number = Math.hypot(velocity.x, velocity.y, velocity.z);
    if (!(length > 0 && Number.isFinite(length)))
      reject("agents." + i + ".velocity", velocity, "Give a finite nonzero heading.");
    if (
      !(at.y >= floor &&
      at.y <= ceiling &&
      Number.isFinite(Math.hypot(at.x, at.y, at.z)))
    )
      reject("agents." + i + ".at", at, "Start inside the height limits.");
  }
  if (
    !(repulsion >= 0 &&
    orientation >= repulsion &&
    attraction >= orientation &&
    Number.isFinite(attraction))
  )
    reject("attraction", attraction, "Order finite zones from repulsion through orientation to attraction.");
  if (!(vision > 0 &&
    vision <= 360))
    reject("vision", vision, "Use a field of view in (0, 360].");
  for (const [key, value] of Object.entries({ speed, turn, step }))
    if (!(value > 0 &&
      Number.isFinite(value)))
      reject(key, value, "Use a positive finite value.");
  if (!(noise >= 0 &&
    Number.isFinite(noise)))
    reject("noise", noise, "Use finite nonnegative noise.");
  if (!(lead >= 0 &&
    lead <= 1))
    reject("lead", lead, "Use a guide weight between zero and one.");
  if (!(floor <=
    ceiling))
    reject("floor", floor, "The floor cannot exceed the ceiling.");
  const guide = spacing.goal && bind(spacing.goal, spacing.start, spacing.end);
  if (guide && !guide.success) errors.push(...guide.errors);
  const start: number | undefined = spacing.start ?? guide?.value?.start;
  const end: number | undefined = spacing.end ?? guide?.value?.end;
  const obstacles: IFlockObstacle[] = [];
  for (const [i, row] of (spacing.obstacles ?? []).entries()) {
    const reach: number = row.radius + (row.fear ?? 0);
    if (!(row.radius > 0 && (row.fear ?? 0) >= 0 && Number.isFinite(reach)))
      reject("obstacles." + i, reach, "Use a positive radius and nonnegative fear distance.");
    const result = bind(row.centre, start, end);
    if (!result.success) errors.push(...result.errors);
    else obstacles.push({ centre: centre(result.value), reach });
  }
  if (
    start === undefined ||
    end === undefined ||
    !(end > start &&
    Number.isFinite(end - start))
  ) {
    if (!guide || guide.success)
      reject("end", end, "Supply an increasing finite interval or a timed guide.");
  } else if (!errors.length) {
    const bodies = prepareFlock(
      spacing,
      start,
      end,
      guide?.value ? centre(guide.value) : undefined,
      obstacles,
    );
    if (bodies)
      return { type: "movement", occurrence, value: { success: true, value: { bodies } } };
    reject("step", step, "Use representable travel and distinct film keys.");
  }
  return {
    type: "movement",
    occurrence,
    value: { success: false, value: null, errors },
  };
}
