import { AutoMovieGeometryFilmToleranceOperations as Tolerance } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
} from "@automovie/interface";

import { poseCurve } from "../human-action/poseCurve";
import { motionFailure } from "../motion/motionFailure";
import { pchipSlopes } from "../movement/pchipSlopes";
import type { IClimbClock } from "./IClimbClock";
import type { prepareClimbFoot } from "./prepareClimbFoot";

type Foot = NonNullable<ReturnType<typeof prepareClimbFoot>["value"]>;
type Curve = ReturnType<typeof poseCurve>;

interface ISwing {
  readonly leave: number;
  readonly touch: number;
  readonly times: readonly number[];
  readonly speed: number;
  readonly forward: Curve;
  readonly rise: Curve;
}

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
  const first = other && other.height !== floor && other.height !== step.height ? other : step;
  const two: boolean = first !== step;
  const approach: number = first.nosing - foot.toe;
  const departure: number = step.nosing - foot.heel;
  if ((up && approach < start) || (!up && departure > step.station))
    return motionFailure("motion.stepClimb", "clearance", index + 1, "a footprint clear of the uphill riser",
      "The measured toe or heel intersects the next face.", ["props", "tread"]);
  waypoint(Math.max(start, approach - margin), (up ? first.height : floor) + lift);
  if (two) {
    if (up) waypoint(step.nosing - foot.toe - margin, step.height + lift);
    else waypoint(first.nosing - foot.heel + margin, floor + lift);
  }
  waypoint(Math.min(step.station, departure + margin), (up ? step.height : two ? first.height : floor) + lift);
  waypoint(step.station, step.height);

  // Allocate the swing by chord length. The same monotonic Hermite
  // interpolation as supportTrajectory prevents either coordinate from
  // overshooting its bracket (SciPy e29dcb65 _cubic.py:263-307 and
  // tests/test_polyint.py:549-570). End velocities match the plants.
  for (const [i, p] of points.entries()) {
    p.time = i === points.length - 1 ? touch : leave + (p.time / distance) * (touch - leave);
    if (i && !(p.time > points[i - 1]!.time && p.z >= points[i - 1]!.z))
      return motionFailure("motion.stepClimb", "timing", index + 1, "distinct ordered swing waypoints",
        "The placed step cannot distinguish the clearance and landing instants.", ["props", "steps"]);
  }
  function curve(axis: "z" | "y"): Curve {
    const slopes: number[] = pchipSlopes(points, axis);
    return poseCurve(points.map((p, i) => ({ second: p.time, value: p[axis],
      velocity: i === 0 || i === points.length - 1 ? 0 : slopes[i] })));
  }
  const forward: Curve = curve("z");
  const rise: Curve = curve("y");
  const speed: number = Math.hypot(forward.speed, rise.speed);
  if (!(speed <= Number.MAX_VALUE && forward.extent + rise.extent <= Number.MAX_VALUE))
    return motionFailure("motion.stepClimb", "range", index + 1, "representable sole positions and speeds",
      "The stair swing exceeds the numerical range.", ["props", "steps"]);
  return { success: true, value: { leave, touch, speed, forward, rise, times: points.map((p) => p.time) } };
}
