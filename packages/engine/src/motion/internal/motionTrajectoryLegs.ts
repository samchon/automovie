import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieSpeedProfile,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineMotionTrajectory } from "../AutoMovieEngineMotionTrajectory";
import { motionTrajectoryJerk } from "./motionTrajectoryJerk";
import type { IMotionTrajectoryPath } from "./IMotionTrajectoryPath";
import type { IMotionTrajectoryPathJoin } from "./IMotionTrajectoryPathJoin";
import type { IMotionTrajectoryPathLeg } from "./IMotionTrajectoryPathLeg";
import type { IMotionTrajectoryPathPose } from "./IMotionTrajectoryPathPose";
import type { IMotionTrajectoryPathRow } from "./IMotionTrajectoryPathRow";
import { prepareMotionTrajectoryPath } from "./prepareMotionTrajectoryPath";
import { prepareMotionTrajectoryCurvature } from "./prepareMotionTrajectoryCurvature";
import { readMotionTrajectorySteepestRate } from "./readMotionTrajectorySteepestRate";
import { refuseTrajectory } from "./refuseTrajectory";

/*
 * How a trajectory of legs is planned: its legs laid by `motionTrajectoryPath`, its
 * speed marks admitted and handed to the engine's speed profile, and each
 * second's state read back from the row that holds it. Moved from the
 * archetype trajectory (#4329, K6) with its refusals, instants and arithmetic
 * unchanged, so a trajectory without clothoids plans to the same bits.
 */
export namespace motionTrajectoryLegs {
  /*
   * A trajectory of legs made ready to sample, as
   * `AutoMovieEngineMotionTrajectoryPlanner.plan` documents it; refuses through
   * `refuseTrajectory`.
   */
  export function plan(
    trajectory: IAutoMovieMotionTrajectory.ITrajectory,
  ): IAutoMovieMotionTrajectory.IPlan {
    function refuse(
      axis: string,
      value: unknown,
      reason: string,
      feasible: IAutoMovieMotionTrajectory.IRange | null = null,
      fix: string = "give the trajectory a start, positive lengths, radii, speeds and rates, and nonzero turns",
    ): never {
      return refuseTrajectory(
        `trajectory.${axis}`,
        value,
        reason,
        fix,
        feasible,
      );
    }
    if (trajectory.legs.length === 0)
      refuse("legs", 0, "a trajectory needs a leg");
    const admitPositive = (name: string, value: number | undefined): void => {
      if (value !== undefined && value <= 0)
        refuse(name, value, `${name} must be positive`);
    };
    admitPositive("cruise", trajectory.cruise);
    admitPositive("acceleration", trajectory.acceleration);
    admitPositive("deceleration", trajectory.deceleration);
    // A rate the trajectory's speed changes read, refused as missing only where one is read.
    function prepareRate(
      name: "acceleration" | "deceleration",
      stated: number | undefined,
    ): (from: number, to: number) => number {
      return (from: number, to: number): number =>
        stated ??
        refuse(
          name,
          undefined,
          `the trajectory goes from ${from} to ${to} m/s, which needs its ${name}`,
          null,
          `give the trajectory's ${name} in metres per second squared`,
        );
    }
    const accelerationFor: (from: number, to: number) => number = prepareRate(
      "acceleration",
      trajectory.acceleration,
    );
    const decelerationFor: (from: number, to: number) => number = prepareRate(
      "deceleration",
      trajectory.deceleration,
    );

    // Each leg's stretch, and the rows that lay it.
    const laid: IMotionTrajectoryPath =
      prepareMotionTrajectoryPath(trajectory);
    const rows: readonly IMotionTrajectoryPathRow[] = laid.rows;
    const legs: readonly IMotionTrajectoryPathLeg[] = laid.legs;
    const length: number = laid.length;

    // The speed marks, each reachable from the one before it.
    const start: number = trajectory.time ?? 0;
    const startSpeed: number = trajectory.startSpeed ?? 0;
    const admitUnsigned = (name: string, value: number): void => {
      if (value < 0) refuse(name, value, `${name} must not be negative`);
    };
    admitUnsigned("startSpeed", startSpeed);
    admitUnsigned("endSpeed", trajectory.endSpeed ?? 0);
    const marks: readonly number[] | undefined = trajectory.speeds;
    const stretches: IAutoMovieSpeedProfile.IStretchPlan[] = [];
    const legStretch: number[] = [];
    function reach(
      from: number,
      span: number,
      axis: string,
      value: number,
      cap: number,
    ): void {
      // A stretch entered at its cap never speeds up and one that ends at it never slows: each bound reads its rate where it is given or used, and is the entry speed where the trajectory neither gives nor needs it.
      const rises: boolean = from < cap;
      const falls: boolean = value < cap;
      // Braking all the way and accelerating all the way: v squared less or plus twice the rate times the span.
      const minimum: number =
        trajectory.deceleration !== undefined || falls
          ? Math.sqrt(
              Math.max(
                0,
                from * from - 2 * decelerationFor(from, value) * span,
              ),
            )
          : from;
      const reachable: number =
        trajectory.acceleration !== undefined || rises
          ? Math.sqrt(
              from * from + 2 * accelerationFor(from, value) * span,
            )
          : from;
      const maximum: number = Math.min(reachable, cap);
      if (value < minimum || value > maximum)
        refuse(
          axis,
          value,
          `from ${from} m/s over ${span} m the support reaches only ${minimum} to ${maximum} m/s`,
          { type: "range", minimum, maximum, unit: "m/s" },
          "give a speed the leg can reach at the trajectory's rates, or lengthen the leg",
        );
    }
    if (marks === undefined) {
      const endSpeed: number = trajectory.endSpeed ?? 0;
      if (startSpeed > trajectory.cruise)
        refuse(
          "startSpeed",
          startSpeed,
          `the start speed is above the cruising speed of ${trajectory.cruise} m/s`,
          {
            type: "range",
            minimum: 0,
            maximum: trajectory.cruise,
            unit: "m/s",
          },
          "start at or below the cruising speed",
        );
      reach(startSpeed, length, "endSpeed", endSpeed, trajectory.cruise);
      stretches.push({
        kind: "distance",
        length,
        speed: endSpeed,
        cap: trajectory.cruise,
      });
      legs.forEach((row: IMotionTrajectoryPathLeg, index: number): void => {
        if (row.leg.pause !== undefined)
          refuse(
            `legs[${index}].pause`,
            row.leg.pause,
            "a pause needs the leg to end at rest, which only a speed mark of 0 states",
            null,
            "give the trajectory speed marks with 0 at this leg's end",
          );
      });
    } else {
      if (trajectory.endSpeed !== undefined)
        refuse(
          "endSpeed",
          trajectory.endSpeed,
          "with speed marks the last mark is the end speed",
          null,
          "drop endSpeed and set the last speed mark",
        );
      if (marks.length !== legs.length)
        refuse(
          "speeds",
          marks.length,
          `the trajectory has ${legs.length} legs and ${marks.length} speed marks`,
          null,
          "give one speed mark per leg",
        );
      let before: number = startSpeed;
      legs.forEach((row: IMotionTrajectoryPathLeg, index: number): void => {
        const mark: number = marks[index]!;
        if (mark < 0)
          refuse(`speeds[${index}]`, mark, "a speed mark must not be negative");
        const cap: number =
          before === 0 && mark === 0
            ? trajectory.cruise
            : Math.max(before, mark);
        reach(before, row.span, `speeds[${index}]`, mark, cap);
        legStretch.push(stretches.length);
        stretches.push({
          kind: "distance",
          length: row.span,
          speed: mark,
          cap,
        });
        const pause: number | undefined = row.leg.pause;
        if (pause !== undefined) {
          if (pause <= 0)
            refuse(`legs[${index}].pause`, pause, "a pause must be positive");
          if (mark !== 0 || index === legs.length - 1)
            refuse(
              `legs[${index}].pause`,
              pause,
              mark !== 0
                ? `the leg ends at ${mark} m/s, not at rest`
                : "the last leg ends the trajectory, so nothing follows a pause",
              null,
              "pause only where a leg ends at rest and another follows",
            );
          stretches.push({ kind: "seconds", duration: pause, speed: 0 });
        }
        before = mark;
      });
    }
    const profile: IAutoMovieSpeedProfile.IProfile =
      AutoMovieEngineMotionTrajectory.speedProfile({
        start,
        speed: startSpeed,
        ...(trajectory.acceleration === undefined
          ? {}
          : { acceleration: trajectory.acceleration }),
        ...(trajectory.deceleration === undefined
          ? {}
          : { deceleration: trajectory.deceleration }),
        stretches,
      });

    // The instants: the trajectory's ends, then its speed changes, stops and turns.
    const instants: IInstant[] = [
      { time: profile.start, label: "depart", departs: true },
    ];
    if (marks === undefined) {
      const only: IAutoMovieSpeedProfile.IStretch = profile.stretches[0]!;
      if (only.level > 1e-9)
        instants.push({
          time: only.start + only.up,
          label: "cruise",
          departs: false,
        });
      instants.push({
        time: only.start + only.up + Math.max(0, only.level),
        label: "brake",
        departs: false,
      });
    }

    // Leg by leg, so instants that fall on one second read in the order they happen: a leg's start, its turn, its stop.
    const curvatures: readonly number[] = legCurvatures(rows, legs.length);
    // Each leg with its speed mark, its stretch of the profile and its
    // greatest curvature, joined once where all three are known.
    const walked: readonly IWalkedLeg[] = legs.map(
      (row: IMotionTrajectoryPathLeg, index: number): IWalkedLeg => ({
        row,
        mark: marks?.[index],
        stretch: marks === undefined ? undefined : legStretch[index],
        curvature: curvatures[index]!,
      }),
    );
    const bends: IAutoMovieMotionTrajectory.IBend[] = [];
    walked.forEach(({ row, mark: held, stretch, curvature }: IWalkedLeg, index: number): void => {
      const own: IAutoMovieSpeedProfile.IStretch | null =
        stretch === undefined ? null : profile.stretches[stretch]!;
      if (own !== null && index > 0)
        instants.push({
          time: own.start,
          label: `leg${index + 1}Start`,
          departs: false,
        });
      const begins: number = own === null ? profile.when(row.from) : own.start;
      if (row.leg.kind === "turn") {
        instants.push({
          time: begins,
          label: `turn${index + 1}Start`,
          departs: false,
        });
        instants.push({
          time: profile.when(row.from + row.span),
          label: `turn${index + 1}End`,
          departs: false,
        });
      }

      // The fastest the trajectory lets a bend be taken is its leg's top speed, named by the mark or the rate that sets it.
      const steepest: number =
        row.leg.kind === "turn" ? 1 / row.leg.radius : curvature;
      if (steepest > 0) {
        const before: number =
          marks === undefined
            ? 0
            : index === 0
              ? startSpeed
              : walked[index - 1]!.mark!;
        const mark: number = held ?? 0;
        const cruising: boolean =
          marks === undefined || (before === 0 && mark === 0);
        bends.push({
          radiusField:
            row.leg.kind === "turn"
              ? `trajectory.legs[${index}].radius`
              : row.leg.kind === "clothoid"
                ? `trajectory.legs[${index}].curvature`
                : "trajectory.transition",
          speedField: cruising
            ? "trajectory.cruise"
            : mark >= before
              ? `trajectory.speeds[${index}]`
              : index === 0
                ? "trajectory.startSpeed"
                : `trajectory.speeds[${index - 1}]`,
          radius: row.leg.kind === "turn" ? row.leg.radius : 1 / steepest,
          speed: cruising ? trajectory.cruise : Math.max(before, mark),
          time: begins,
        });
      }
      if (own !== null && held === 0 && index < legs.length - 1) {
        instants.push({
          time: own.end,
          label: `stop${index + 1}`,
          departs: false,
        });
        instants.push({
          time: profile.stretches[walked[index + 1]!.stretch!]!.start,
          label: `depart${index + 1}`,
          departs: true,
        });
      }
    });
    instants.push({ time: profile.end, label: "stop", departs: false });

    // A stretch's fastest speed: the profile's phases each hold one acceleration, so speed is monotone within a phase and its greatest on a stretch is at its ends or at a phase's start inside it.
    function speedAt(distance: number): number {
      return profile.at(profile.when(distance)).speed;
    }
    function fastest(from: number, span: number): number {
      const end: number = from + span;
      let most: number = Math.max(speedAt(from), speedAt(end));
      for (const phase of profile.phases)
        if (phase.from > from && phase.from < end)
          most = Math.max(most, profile.at(phase.start).speed);
      return most;
    }
    const legSpans: IAutoMovieMotionTrajectory.ILegSpan[] = legs.map(
      (
        row: IMotionTrajectoryPathLeg,
      ): IAutoMovieMotionTrajectory.ILegSpan => ({
        from: row.from,
        span: row.span,
        fastest: fastest(row.from, row.span),
      }),
    );
    instants.sort((p: IInstant, q: IInstant): number => p.time - q.time);
    const steps: IAutoMovieMotionTrajectory.IStep[] = laid.joins.map(
      (join: IMotionTrajectoryPathJoin): IAutoMovieMotionTrajectory.IStep => {
        const time: number = profile.when(join.distance);
        return {
          field: `trajectory.legs[${join.index}]`,
          distance: join.distance,
          time: time,
          before: join.before,
          after: join.after,
          speed: profile.at(time).speed,
        };
      },
    );
    const easements: IAutoMovieMotionTrajectory.IEasement[] = [];
    for (const row of rows)
      if (row.shape.type === "clothoid")
        easements.push({
          field: row.shape.inserted
            ? "trajectory.transition"
            : `trajectory.legs[${row.index}]`,
          from: row.from,
          span: row.span,
          curvatureRate:
            (readMotionTrajectorySteepestRate(row.shape, row.run) * row.run) /
            row.span,
          fastest: fastest(row.from, row.span),
        });

    // The seconds between which the state is smooth: phase changes and row joins, merged in order without repeats.
    const edges: number[] = [profile.start, profile.end];
    for (const phase of profile.phases) edges.push(phase.start, phase.end);
    for (const row of rows)
      if (row.from > 0) edges.push(profile.when(row.from));
    edges.sort((p: number, q: number): number => p - q);
    const knots: number[] = edges.filter(
      (value: number, k: number): boolean => k === 0 || value > edges[k - 1]!,
    );

    // A jerk cap averages the profile over its window: every second the plan
    // publishes is read again on the averaged motion.
    const smoothed: motionTrajectoryJerk.ISmoothed | null =
      trajectory.jerk === undefined
        ? null
        : jerked(trajectory, profile, marks, legs);
    if (smoothed !== null) {
      for (const instant of instants) {
        const reached: number = smoothed.when(
          profile.at(instant.time).distance,
        );
        // A departure from rest leaves when the trapezoid does, unless the
        // averaged motion has not yet arrived there.
        instant.time = instant.departs
          ? Math.max(instant.time, reached)
          : reached;
      }
      for (const bend of bends)
        bend.time = smoothed.when(profile.at(bend.time).distance);
      for (const step of steps) {
        step.time = smoothed.when(step.distance);
        step.speed = smoothed.at(step.time).speed;
      }
      const shifted: number[] = [
        ...knots,
        ...knots.map((value: number): number => value + smoothed.window),
      ].sort((p: number, q: number): number => p - q);
      knots.length = 0;
      shifted.forEach((value: number, k: number): void => {
        if (k === 0 || value > shifted[k - 1]!) knots.push(value);
      });
    }
    if (smoothed !== null)
      instants.sort((p: IInstant, q: IInstant): number => p.time - q.time);
    // The trapezoid's acceleration is constant within each phase, so only the
    // averaged profile has a jerk.
    const sampled: (t: number) => motionTrajectoryJerk.IState =
      smoothed === null
        ? (t: number): motionTrajectoryJerk.IState => ({
            ...profile.at(t),
            jerk: 0,
          })
        : (t: number): motionTrajectoryJerk.IState => smoothed.at(t);
    const locate: (distance: number) => number =
      AutoMovieEngineKeyframeSearch.prepareSegment(
        rows.length + 1,
        (index: number): number => states[index]!.from,
        "next",
      );
    const states: readonly IRowState[] = rows.map(
      (row: IMotionTrajectoryPathRow): IRowState => ({
        from: row.from,
        state: prepareRowState(row),
      }),
    );
    return {
      kind: "plan",
      trajectory,
      length,
      end: smoothed?.end ?? profile.end,
      peak: profile.peak,
      instants: instants.map(
        ({ time: seconds, label }: IInstant): IAutoMovieMotionTrajectory.IPlanInstant => ({
          time: seconds,
          label,
        }),
      ),
      bends,
      legSpans,
      steps,
      easements,
      knots,
      profile: smoothed === null ? profile : null,
      when: smoothed === null ? profile.when : smoothed.when,
      at: (t: number): IAutoMovieMotionTrajectory.IState => {
        const sample: motionTrajectoryJerk.IState = sampled(t);
        return states[locate(sample.distance)]!.state(sample);
      },
    };
  }
}

/* A published instant, and whether the entity leaves rest there. */
interface IInstant extends IAutoMovieMotionTrajectory.IPlanInstant {
  departs: boolean;
}

/* One leg with its speed mark, its stretch of the profile and its curvature. */
interface IWalkedLeg {
  row: IMotionTrajectoryPathLeg;
  mark: number | undefined;
  stretch: number | undefined;
  curvature: number;
}

/* One row's first distance and its state reader. */
interface IRowState {
  from: number;
  state: (
    sample: motionTrajectoryJerk.IState,
  ) => IAutoMovieMotionTrajectory.IState;
}

/*
 * The greatest curvature on each leg's eased rows: a clothoid's, or the
 * easements a transition inserted into a straight.
 */
function legCurvatures(
  rows: readonly IMotionTrajectoryPathRow[],
  count: number,
): number[] {
  const steepest: number[] = Array.from({ length: count }, (): number => 0);
  for (const row of rows)
    if (row.shape.type === "clothoid")
      steepest[row.index] = Math.max(
        steepest[row.index]!,
        Math.abs(row.shape.start),
        Math.abs(prepareMotionTrajectoryCurvature(row.shape)(row.run)),
      );
  return steepest;
}

/*
 * A reader of the state on one row by the profile's state there.
 */
function prepareRowState(
  row: IMotionTrajectoryPathRow,
): (
  sample: motionTrajectoryJerk.IState,
) => IAutoMovieMotionTrajectory.IState {
  // Nose up by the grade's angle in the direction of travel: a turn about the entity's own `+X` by the negative angle, since a positive one tips `+Z` down.
  const climb: number =
    row.rise === 0
      ? 0
      : (Math.atan(row.rise / row.run) / DEGREE) * (row.reverse ? -1 : 1);
  const tipped: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-climb);
  const direction: number = row.reverse ? -1 : 1;
  const grade: number = row.rise === 0 ? 0 : row.rise / row.run;
  const squared: number = row.span * row.span;
  const yawed: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const rotation: (heading: number) => IAutoMovieQuaternion = (
    heading: number,
  ): IAutoMovieQuaternion => {
    const yaw: IAutoMovieQuaternion = yawed(heading);
    return climb === 0
      ? yaw
      : AutoMovieEngineQuaternion.normalize(
          AutoMovieEngineQuaternion.multiply(yaw, tipped),
        );
  };
  return ({
    distance,
    speed,
    acceleration,
    jerk,
  }: motionTrajectoryJerk.IState): IAutoMovieMotionTrajectory.IState => {
    const along: number = Math.min(row.span, distance - row.from);
    const pose: IMotionTrajectoryPathPose = row.advance(along);
    return {
      distance,
      speed,
      acceleration,
      jerk,
      progress: row.progress + direction * along,
      grade,
      curvature: pose.curvature,
      curvatureRate: (pose.rate * row.run) / row.span,
      curvatureSecond: (pose.second * row.run * row.run) / squared,
      reverse: row.reverse,
      placement: {
        translation: { x: pose.x, y: pose.y, z: pose.z },
        rotation: rotation(pose.heading),
        scale: { x: 1, y: 1, z: 1 },
      },
    };
  };
}

/* Radians per degree. */
const DEGREE: number = Math.PI / 180;

/*
 * Admit a trajectory's jerk cap and average its profile: the cap must be
 * positive, the trajectory must start and end at rest, since a window over a
 * moving start or end would set the entity off late or overrun its end, and
 * every pause must outlast the window, or the entity would not have come to
 * rest before it sets off again.
 */
function jerked(
  trajectory: IAutoMovieMotionTrajectory.ITrajectory,
  profile: IAutoMovieSpeedProfile.IProfile,
  marks: readonly number[] | undefined,
  legs: readonly IMotionTrajectoryPathLeg[],
): motionTrajectoryJerk.ISmoothed {
  const jerk: number = trajectory.jerk!;
  const fix: string =
    "start and end the trajectory at rest, give a positive jerk, and pause at least its ramp";
  if (jerk <= 0)
    refuseTrajectory(
      "trajectory.jerk",
      jerk,
      "a jerk cap must be positive",
      fix,
    );
  if ((trajectory.startSpeed ?? 0) !== 0)
    refuseTrajectory(
      "trajectory.startSpeed",
      trajectory.startSpeed,
      "a jerk-capped trajectory starts at rest",
      fix,
      { type: "range", minimum: 0, maximum: 0, unit: "m/s" },
    );
  const last: number =
    marks === undefined ? (trajectory.endSpeed ?? 0) : marks.at(-1)!;
  if (last !== 0)
    refuseTrajectory(
      marks === undefined
        ? "trajectory.endSpeed"
        : `trajectory.speeds[${marks.length - 1}]`,
      last,
      "a jerk-capped trajectory ends at rest",
      fix,
      { type: "range", minimum: 0, maximum: 0, unit: "m/s" },
    );
  const window: number = motionTrajectoryJerk.window(profile, jerk);
  legs.forEach((row: IMotionTrajectoryPathLeg, index: number): void => {
    const pause: number | undefined = row.leg.pause;
    if (pause !== undefined && pause < window)
      refuseTrajectory(
        `trajectory.legs[${index}].pause`,
        pause,
        `a ${pause} s pause is shorter than the jerk cap's ${window} s ramp`,
        fix,
        { type: "range", minimum: window, maximum: null, unit: "s" },
      );
  });
  return motionTrajectoryJerk.prepareSmooth(profile, window);
}
