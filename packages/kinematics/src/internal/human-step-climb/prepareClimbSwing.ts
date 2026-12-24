import {
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryFilmToleranceOperations as Tolerance,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
} from "@automovie/interface";

import { poseCurve } from "../human-action/poseCurve";
import { FOOT_BEARING } from "../human-support/FOOT_BEARING";
import { invertSwingShare } from "../human-support/invertSwingShare";
import { motionFailure } from "../motion/motionFailure";
import { pchipSlopes } from "../movement/pchipSlopes";
import type { IClimbClock } from "./IClimbClock";
import type { prepareClimbFoot } from "./prepareClimbFoot";

export function prepareClimbSwing(
  clock: IClimbClock, index: number, foot: Foot, leave: number, touch: number, lift: number,
): IAutoMovieResult<ISwing, IAutoMovieCompilerFinding, null> {
  const step = clock.steps[index]!;
  const from = clock.steps[index - 2];
  const other = clock.steps[index - 1];
  const start: number = from?.station ?? 0;
  const floor: number = from?.height ?? 0;
  const up: boolean = step.height > floor;
  const margin: number = Tolerance.FILM_SITE;
  const points = [{ x: 0, y: floor, z: start, time: 0 }];
  let distance: number = 0;
  function waypoint(z: number, y: number): void {
    const last = points[points.length - 1]!;
    distance += Math.hypot(z - last.z, y - last.y);
    points.push({ x: 0, z, y, time: distance });
  }
  // jrl-walkgen ec75f4e83862 StepOverPlanner.cpp:777-793,1087-1104
  // and tests/TestFootPrintPGInterface.cpp:846-862. Expand each face by
  // the sole extent. A stride crosses one or two consecutive faces.
  const first = other && other.height !== floor && other.height !== step.height
    ? other
    : step;
  const two: boolean = first !== step;
  const approach: number = first.nosing - foot.toe;
  const departure: number = step.nosing - foot.heel;
  if ((up && approach < start) || (!up && departure > step.station))
    return motionFailure("motion.stepClimb", "clearance", index + 1, "a footprint clear of the uphill riser",
      "The measured toe or heel intersects the next face.", ["props", "tread"]);
  // Leave and meet the bearing band straight up and down, so a sole that is
  // still loaded by the floor plane has no horizontal speed.
  if (lift > FOOT_BEARING) waypoint(start, floor + FOOT_BEARING);
  waypoint(
    Math.max(start, approach - margin),
    (up ? first.height : floor) + lift,
  );
  if (two) {
    if (up) waypoint(step.nosing - foot.toe - margin, step.height + lift);
    else waypoint(first.nosing - foot.heel + margin, floor + lift);
  }
  waypoint(
    Math.min(step.station, departure + margin),
    (up ? step.height : two ? first.height : floor) + lift,
  );
  if (lift > FOOT_BEARING) waypoint(step.station, step.height + FOOT_BEARING);
  waypoint(step.station, step.height);

  // Shape the path by chord length. The same monotonic Hermite
  // interpolation as supportTrajectory prevents either coordinate from
  // overshooting its bracket (SciPy e29dcb65 _cubic.py:263-307 and
  // tests/test_polyint.py:549-570). The minimum-jerk clock then runs the
  // path from rest to rest, so the plants meet no jump in speed.
  const rest = Sampling.prepareMinimumJerk();
  const span: number = touch - leave;
  const times: number[] = points.map((p, i) =>
    i === points.length - 1
      ? touch
      : leave + invertSwingShare(p.time / distance, rest) * span,
  );
  if (
    points.some((p, i) => i && !(times[i]! > times[i - 1]! && p.time > points[i - 1]!.time && p.z >= points[i - 1]!.z))
  )
    return motionFailure("motion.stepClimb", "timing", index + 1, "distinct ordered swing waypoints",
      "The placed step cannot distinguish the clearance and landing instants.", ["props", "steps"]);
  const slopes = { z: pchipSlopes(points, "z"), y: pchipSlopes(points, "y") };
  function curve(axis: "z" | "y"): ReturnType<typeof poseCurve> {
    return poseCurve(
      points.map((p, i) => ({
        second: p.time,
        value: p[axis],
        velocity: slopes[axis][i],
      })),
    );
  }
  const forward = curve("z");
  const rise = curve("y");
  const speed: number = Math.hypot(forward.speed, rise.speed) * distance * rest.rate(0.5) /
    span;
  if (
    !(speed <= Number.MAX_VALUE &&
    forward.extent + rise.extent <= Number.MAX_VALUE)
  )
    return motionFailure("motion.stepClimb", "range", index + 1, "representable sole positions and speeds",
      "The stair swing exceeds the numerical range.", ["props", "steps"]);
  function at(second: number, before: boolean) {
    const u: number = (second - leave) / span;
    const along: number = rest.share(u) * distance;
    const rate: number = rest.rate(u) * distance / span;
    const z = forward.at(along, before), y = rise.at(along, before);
    return { z: z.value, y: y.value, dz: z.rate * rate, dy: y.rate * rate };
  }
  return { success: true, value: { leave, touch, speed, times, at } };
}

type Foot = NonNullable<ReturnType<typeof prepareClimbFoot>["value"]>;

interface ISwing {
  readonly leave: number;
  readonly touch: number;
  readonly times: readonly number[];
  readonly speed: number;
  at(
    second: number,
    before: boolean,
  ): { z: number; y: number; dz: number; dy: number };
}
