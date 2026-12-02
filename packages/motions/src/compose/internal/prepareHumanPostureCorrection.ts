import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

import { prepareHumanSampledTrajectory } from "../../posture/internal/prepareHumanSampledTrajectory";
import type { IPrepareHumanPostureCorrectionRequirement } from "./IPrepareHumanPostureCorrectionRequirement";

/*
 * Prepare a balance correction over a window as a trajectory of the changes it
 * makes, solved in preparation on the posture it corrects.
 *
 * What the correction changes, the root, the heading's three angles and each
 * joint it sets, is the value of a sampled trajectory
 * (`prepareHumanSampledTrajectory`): AutoKnots (Vitenti et al. 2024,
 * arXiv:2412.13423) places its knots to the caller's requirement, and the
 * shared minimum-jerk path (Flash and Hogan 1985, J. Neurosci. 5(7):1688) joins
 * them. The correction (a constrained fit, a search or a resolve of the posture
 * it reads) runs only at those knots, on the uncorrected posture there. Each
 * second the support or the weight changes at (`marks`) is a forced knot the
 * trajectory passes without stopping. The root's change is read in units of its
 * requirement and each angle's in units of the angle requirement, so one
 * absolute tolerance of one is each coordinate's own requirement.
 *
 * A read adds the trajectory's change at its second to the posture it is given,
 * with no fit, search or resolve; outside the window the posture is left as it
 * is, the correction's weight being none there. The joints traced are those
 * the correction writes at the window's ends and its forced knots; a joint no
 * knot changes is not written.
 * Parameter upstream: The uncorrected posture at a second.
 * Parameter window: The correction's window.
 * Parameter events: Seconds the correction's support or weight changes at.
 * Parameter correct: The exact correction of a posture at a second.
 * Parameter requirement: The correction's own resolution.
 * Returns: The corrected posture at a second.
 */
export function prepareHumanPostureCorrection(
  upstream: (t: number) => IAutoMovieMotionHumanPosture,
  window: NonNullable<IAutoMovieMotionHumanBalance.Window>,
  events: readonly number[],
  correct: (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ) => IAutoMovieMotionHumanPosture,
  requirement: IPrepareHumanPostureCorrectionRequirement,
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieMotionHumanPosture {
  const { start: start, end: end } = window;
  const { root, angle } = requirement;
  const marks: number[] = prepareHumanPostureCorrectionMarks(window, events);
  function solve(time: number): IPair {
    const before: IAutoMovieMotionHumanPosture = upstream(time);
    return { time, before, after: correct(before, time) };
  }

  // The forced knots solved first, the joints they write fixing the trajectory's
  // coordinates; the trajectory samples them again from these solutions.
  const forced: readonly IPair[] = [start, ...marks, end].map(solve);
  const next: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
      forced.length,
      (k: number): number => forced[k]!.time,
    );
  const bones: readonly AutoMovieHumanoidBone[] = forced.reduce(
    (
      held: readonly AutoMovieHumanoidBone[],
      { after }: IPair,
    ): readonly AutoMovieHumanoidBone[] => [
      ...held,
      ...(Object.keys(after.joints) as AutoMovieHumanoidBone[]).filter(
        (bone: AutoMovieHumanoidBone): boolean => !held.includes(bone),
      ),
    ],
    [],
  );

  // Each traced joint, its first coordinate and whether some knot changes it,
  // marked as the knots are solved.
  const traced: readonly ITraced[] = bones.map(
    (bone: AutoMovieHumanoidBone, i: number): ITraced => ({
      bone,
      first: 6 + 3 * i,
      changed: false,
    }),
  );
  const trajectory: (t: number) => number[] = prepareHumanSampledTrajectory({
    from: start,
    to: end,
    marks,
    sample: (t: number): number[] => {
      const known: IPair | undefined = forced[next(t)];
      const { before, after }: IPair =
        known !== undefined && known.time === t ? known : solve(t);
      const value: number[] = [
        (after.root.x - before.root.x) / root,
        (after.root.y - before.root.y) / root,
        (after.root.z - before.root.z) / root,
        (after.yaw - before.yaw) / angle,
        (after.pitch - before.pitch) / angle,
        (after.roll - before.roll) / angle,
      ];
      for (const joint of traced) {
        const a: readonly [number, number, number] =
          before.joints[joint.bone] ?? ZERO;
        const b: readonly [number, number, number] =
          after.joints[joint.bone] ?? a;
        if (a[0] !== b[0] || a[1] !== b[1] || a[2] !== b[2])
          joint.changed = true;
        value.push(
          (b[0] - a[0]) / angle,
          (b[1] - a[1]) / angle,
          (b[2] - a[2]) / angle,
        );
      }
      return value;
    },
    tolerance: { kind: "absolute", absolute: 1 },
    step: requirement.step,
  });
  const written: readonly ITraced[] = traced.filter(
    ({ changed }: ITraced): boolean => changed,
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanPosture => {
    if (!(start <= t && t < end)) return posture;
    const d: number[] = trajectory(t);
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    for (const { bone, first } of written) {
      const a: readonly [number, number, number] = posture.joints[bone] ?? ZERO;
      joints[bone] = [
        a[0] + d[first]! * angle,
        a[1] + d[first + 1]! * angle,
        a[2] + d[first + 2]! * angle,
      ];
    }
    return {
      ...posture,
      root: {
        x: posture.root.x + d[0]! * root,
        y: posture.root.y + d[1]! * root,
        z: posture.root.z + d[2]! * root,
      },
      yaw: posture.yaw + d[3]! * angle,
      pitch: posture.pitch + d[4]! * angle,
      roll: posture.roll + d[5]! * angle,
      joints,
    };
  };
}

/*
 * The forced knots of a correction over a window: its ramps' ends and its
 * support phase's bounds, where its weight changes, and each event, where its
 * support changes, strictly inside the window, ascending and distinct.
 * Parameter window: The correction's window.
 * Parameter events: Seconds the correction's support or weight changes at.
 * Returns: The forced knot seconds.
 */
export function prepareHumanPostureCorrectionMarks(
  window: NonNullable<IAutoMovieMotionHumanBalance.Window>,
  events: readonly number[],
): number[] {
  const { start: start, end: end } = window;
  return [
    start + window.ramp.in,
    end - window.ramp.out,
    ...(window.phase === undefined ? [] : [window.phase.start, window.phase.end]),
    ...events,
  ]
    .filter((t: number): boolean => t > start && t < end)
    .sort((a: number, b: number): number => a - b)
    .filter(
      (t: number, i: number, all: number[]): boolean =>
        i === 0 || t > all[i - 1]!,
    );
}

/*
 * A knot's second and its uncorrected and corrected postures.
 */
interface IPair {
  time: number;
  before: IAutoMovieMotionHumanPosture;
  after: IAutoMovieMotionHumanPosture;
}

/*
 * A joint the trajectory traces: its first coordinate, and whether some knot
 * changes it.
 */
interface ITraced {
  readonly bone: AutoMovieHumanoidBone;
  readonly first: number;
  changed: boolean;
}

/*
 * The angles of a joint a posture leaves out.
 */
const ZERO: readonly [number, number, number] = [0, 0, 0];
