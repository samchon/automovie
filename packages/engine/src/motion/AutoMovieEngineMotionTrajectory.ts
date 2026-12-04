import type {
  AutoMovieEasing,
  AutoMoviePathGround,
  IAutoMovieClassifyLocomoteGroundDisplacement,
  IAutoMovieExpression,
  IAutoMovieFollowPathMotion,
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieKeyframe,
  IAutoMovieMinimumJerk,
  IAutoMovieMotion,
  IAutoMovieMotionTrajectoryInterval,
  IAutoMoviePathFrame,
  IAutoMoviePathLocomotion,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieSpeedProfile,
  IAutoMovieSuperposeMinimumJerk,
  IAutoMovieTransform,
  IAutoMovieVector3,
  IAutoMovieWarpRoot,
} from "@automovie/interface";

import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineLocomoteGroundEpsilon } from "./AutoMovieEngineLocomoteGroundEpsilon";
import { AutoMovieEngineMotionSampling } from "./AutoMovieEngineMotionSampling";
import { AutoMovieEngineMotionWarp } from "./AutoMovieEngineMotionWarp";
import { integrateMotionTrajectoryDynamics } from "../internal/motion-trajectory/integration/integrateMotionTrajectoryDynamics";
import { MOTION_TRAJECTORY_INTEGRATION_STEP } from "../internal/motion-trajectory/integration/MOTION_TRAJECTORY_INTEGRATION_STEP";

/** Public operations for Auto Movie Engine Motion Trajectory. */
export namespace AutoMovieEngineMotionTrajectory {
  /**
   * Progress along a path in time from speed marks: how far a moving thing has
   * gone and how fast it goes at any film second, with its acceleration and
   * braking bounded, in closed form.
   *
   * The path is cut into stretches, each ending at a speed mark. A distance
   * stretch covers a stated length and ends at its mark: from the speed it
   * enters at, the mover accelerates at the profile's acceleration toward the
   * stretch's cap, holds it, and brakes at the profile's deceleration so as to
   * reach the mark exactly at the stretch's end; a stretch too short to reach
   * its cap peaks where accelerating and braking meet. A seconds stretch lasts
   * a stated time and changes speed at a constant rate from its entry to its
   * mark, the one profile two speeds and a duration fix. The mover may start
   * already moving and end still moving, and it holds at the path's start until
   * the profile's first second. A distance stretch entered and left at its cap
   * holds that speed throughout and reads neither rate, so a path run at one
   * speed needs none; a stretch that changes speed needs the rates it uses.
   * Every phase therefore has a constant acceleration, so distance is quadratic
   * in time and time a square root of distance.
   *
   * A braking phase is evaluated back from its end, so a distance stretch ends
   * at its stretch's length and its mark exactly, with no rounding carried in
   * from the phases before it.
   *
   * @param props The start, the rates and the stretches.
   * @returns The profile.
   * @throws {Error} When the start, a given rate, a speed, a length, a duration
   *   or a cap is not in its range, a stretch that changes speed lacks a rate
   *   it needs, a distance stretch's mark lies outside what its length can
   *   reach, its cap is below its entry or its mark, or a seconds stretch
   *   changes speed faster than the rates allow.
   */
  export function speedProfile(
    props: IAutoMovieSpeedProfile.IProps,
  ): IAutoMovieSpeedProfile.IProfile {
    function fail(what: string): never {
      throw new Error(`speedProfile: ${what}`);
    }
    const admitRate = (name: string, rate: number | undefined): void => {
      if (rate !== undefined && rate <= 0)
        fail(`${name} ${rate} is not positive`);
    };
    admitRate("acceleration", props.acceleration);
    admitRate("deceleration", props.deceleration);
    // A rate is read only by a stretch that changes speed; one that needs a missing rate fails there.
    const prepareRate =
      (name: string, rate: number | undefined): ((k: number) => number) =>
      (k: number): number =>
        rate ??
        fail(`stretch ${k} changes speed, which needs the profile's ${name}`);
    const accelerationFor: (k: number) => number = prepareRate(
      "acceleration",
      props.acceleration,
    );
    const decelerationFor: (k: number) => number = prepareRate(
      "deceleration",
      props.deceleration,
    );
    if (props.speed < 0) fail(`the start speed ${props.speed} is negative`);

    const phases: IAutoMovieSpeedProfile.IPhase[] = [];
    const stretches: IAutoMovieSpeedProfile.IStretch[] = [];
    let t: number = props.start;
    let s: number = 0;
    let v: number = props.speed;
    for (const [k, stretch] of props.stretches.entries()) {
      const end: number = stretch.speed;
      if (end < 0) fail(`stretch ${k}'s speed ${end} is negative`);
      if (stretch.kind === "seconds") {
        // One constant rate from the entry speed to the mark over the stated time.
        const duration: number = stretch.duration;
        if (duration <= 0)
          fail(`stretch ${k}'s duration ${duration} is not positive`);
        const change: number = (end - v) / duration;
        if (change > 0 && change > accelerationFor(k))
          fail(
            `stretch ${k} speeds up at ${change} m/s squared, past the acceleration ${props.acceleration}`,
          );
        if (change < 0 && -change > decelerationFor(k))
          fail(
            `stretch ${k} slows at ${-change} m/s squared, past the deceleration ${props.deceleration}`,
          );
        const to: number = s + ((v + end) * duration) / 2;
        phases.push({
          start: t,
          end: t + duration,
          from: s,
          to,
          speed: v,
          acceleration: change,
          anchor: "start",
          stretch: k,
        });
        stretches.push({
          start: t,
          end: t + duration,
          from: s,
          to,
          peak: Math.max(v, end),
          up: change > 0 ? duration : 0,
          level: change === 0 ? duration : 0,
          down: change < 0 ? duration : 0,
        });
        t += duration;
        s = to;
        v = end;
        continue;
      }

      // A distance stretch: accelerate toward the cap, hold, brake onto the mark.
      const length: number = stretch.length;
      const cap: number = stretch.cap;
      if (length <= 0) fail(`stretch ${k}'s length ${length} is not positive`);
      if (cap <= 0 || cap < v || cap < end)
        fail(
          `stretch ${k}'s cap ${cap} is not positive or lies below its entry ${v} or its mark ${end}`,
        );
      // A stretch entered at its cap never speeds up and one that ends at it never slows; each reads only the rate it uses, and its peak is its cap.
      const rises: boolean = v < cap;
      const falls: boolean = end < cap;
      // A rate the stretch does not use still labels its empty phase when given, so a profile with both rates lays as it always has.
      const a: number = rises ? accelerationFor(k) : (props.acceleration ?? 0);
      const b: number = falls ? decelerationFor(k) : (props.deceleration ?? 0);
      const highest: number = rises ? Math.sqrt(v * v + 2 * a * length) : v;
      const lowest: number = falls
        ? Math.sqrt(Math.max(0, v * v - 2 * b * length))
        : v;
      if (end < lowest || end > highest)
        fail(
          `stretch ${k}'s mark ${end} lies outside the ${lowest} to ${highest} m/s its length reaches`,
        );
      const peak: number =
        rises && falls
          ? Math.min(
              cap,
              Math.sqrt(
                (2 * length * a * b + b * v * v + a * end * end) / (a + b),
              ),
            )
          : cap;
      const up: number = rises ? (peak - v) / a : 0;
      const down: number = falls ? (peak - end) / b : 0;
      const upDistance: number = ((v + peak) * up) / 2;
      const downDistance: number = ((peak + end) * down) / 2;
      const level: number = (length - upDistance - downDistance) / peak;
      const finish: number = s + length;
      const cruising: number = t + up;
      const braking: number = cruising + level;
      phases.push(
        {
          start: t,
          end: cruising,
          from: s,
          to: s + upDistance,
          speed: v,
          acceleration: a,
          anchor: "start",
          stretch: k,
        },
        {
          start: cruising,
          end: braking,
          from: s + upDistance,
          to: finish - downDistance,
          speed: peak,
          acceleration: 0,
          anchor: "start",
          stretch: k,
        },
        {
          start: braking,
          end: braking + down,
          from: finish - downDistance,
          to: finish,
          speed: end,
          acceleration: -b,
          anchor: "end",
          stretch: k,
        },
      );
      stretches.push({
        start: t,
        end: braking + down,
        from: s,
        to: finish,
        peak,
        up,
        level,
        down,
      });
      t = braking + down;
      s = finish;
      v = end;
    }

    const length: number = s;
    const first: number = props.start;
    const last: number = t;
    const moving: readonly IMoving[] = phases.map(prepareMoving);
    const arrivals: readonly ((distance: number) => number)[] =
      phases.map(prepareArrival);
    const inTime: IReaching = reachingPhases(
      phases.map(({ end }: IAutoMovieSpeedProfile.IPhase): number => end),
    );
    const inDistance: IReaching = reachingPhases(
      phases.map(({ to }: IAutoMovieSpeedProfile.IPhase): number => to),
    );
    const phaseAfter: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        inTime.ends.length,
        (index: number): number => inTime.ends[index]!,
      );
    const phaseReaching: (distance: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAtOrAfter(
        inDistance.ends.length,
        (index: number): number => inDistance.ends[index]!,
      );
    function at(t: number): IAutoMovieSpeedProfile.IState {
      // Held at the start before the first second, then moving at the start speed from it.
      if (t < first) return { distance: 0, speed: 0, acceleration: 0 };
      if (phases.length === 0 || t === first)
        return { distance: 0, speed: props.speed, acceleration: 0 };
      const clamped: number = Math.min(last, t);
      // The last second is the last phase's that reaches it.
      const index: number =
        inTime.phases[
          Math.min(inTime.phases.length - 1, phaseAfter(clamped))
        ]!;
      return {
        ...moving[index]!(clamped),
        acceleration: t > last ? 0 : phases[index]!.acceleration,
      };
    }
    function when(distance: number): number {
      const d: number = Math.max(0, Math.min(length, distance));
      const index: number | undefined = inDistance.phases[phaseReaching(d)];
      if (index === undefined) return phases.length === 0 ? first : last;
      return arrivals[index]!(d);
    }
    return {
      phases,
      stretches,
      start: first,
      end: last,
      length,
      peak: stretches.reduce(
        (most: number, stretch: IAutoMovieSpeedProfile.IStretch): number =>
          Math.max(most, stretch.peak),
        props.speed,
      ),
      at,
      when,
    };
  }

  /**
   * The speeds a stretch of a length can end at from an entry speed under the
   * rates: from braking all the way to accelerating all the way.
   *
   * @param speed The entry speed, metres per second.
   * @param length The stretch's length, metres.
   * @param acceleration The acceleration, metres per second squared.
   * @param deceleration The braking, metres per second squared.
   * @returns The least and greatest end speed, metres per second; the least is
   *   0 when the stretch is long enough to stop in.
   */
  export function speedProfileReach(
    speed: number,
    length: number,
    acceleration: number,
    deceleration: number,
  ): IAutoMovieSpeedProfile.IReachResult {
    return {
      minimum: Math.sqrt(Math.max(0, speed * speed - 2 * deceleration * length)),
      maximum: Math.sqrt(speed * speed + 2 * acceleration * length),
    };
  }

  /**
   * A point moved by overlapping minimum-jerk units, each adding its own
   * displacement over its own time window.
   *
   * Flash and Henis (1991, J. Cogn. Neurosci. 3:220) and Henis and Flash (1995)
   * found that when a target jumps during a reach, the observed hand path is
   * fitted best by superposing a second minimum-jerk unit, from the old target
   * to the new one, on the unmodified first, rather than by aborting and
   * re-planning; Meyer et al. (1988) model corrective submovements the same
   * way. Because every unit is a quintic with zero velocity and acceleration at
   * its ends, the sum is continuous in position, velocity and acceleration at
   * every unit's start and end, ends at rest at the origin plus every
   * displacement, and equals the first unit alone when a later unit's
   * displacement is zero. position reads only that same accumulated point,
   * omitting derivative profiles and velocity/acceleration/state records. Every
   * unit still receives its original positive-duration check and
   * normalized-time admission; an empty unit list performs no time admission,
   * as in the complete reader.
   *
   * @param units Displacements in metres with their start and end in seconds.
   * @returns A reader of the position (m), velocity (m/s) and acceleration
   *   (m/s²) by where the point starts, metres, and `t` seconds.
   */
  export function prepareSuperposeMinimumJerk(
    units: readonly IAutoMovieSuperposeMinimumJerk.IUnit[],
  ): (
    origin: IAutoMovieVector3,
    t: number,
  ) => IAutoMovieSuperposeMinimumJerk.IState {
    const prepared: readonly IPreparedUnit[] = units.map(
      (unit: IAutoMovieSuperposeMinimumJerk.IUnit): IPreparedUnit => {
        const duration: number = unit.end - unit.start;
        return {
          displacement: unit.displacement,
          duration,
          square: duration * duration,
          ratio: prepareUnitRatio(unit),
        };
      },
    );
    const { profile }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    return (
      origin: IAutoMovieVector3,
      t: number,
    ): IAutoMovieSuperposeMinimumJerk.IState => {
      const position: IAutoMovieVector3 = { ...origin };
      const velocity: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      const acceleration: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      for (const { displacement, duration, square, ratio } of prepared) {
        const { s, ds, dds }: IAutoMovieMinimumJerk.IProfile = profile(
          ratio(t),
        );
        position.x += displacement.x * s;
        position.y += displacement.y * s;
        position.z += displacement.z * s;
        velocity.x += (displacement.x * ds) / duration;
        velocity.y += (displacement.y * ds) / duration;
        velocity.z += (displacement.z * ds) / duration;
        acceleration.x += (displacement.x * dds) / square;
        acceleration.y += (displacement.y * dds) / square;
        acceleration.z += (displacement.z * dds) / square;
      }
      return { position, velocity, acceleration };
    };
  }

  /**
   * The same accumulated position in metres, with one fresh point and no
   * velocity/acceleration/state records. Original unit order, positive-duration
   * admission, normalized-time refusal and position arithmetic remain; empty
   * units return a fresh origin clone without adding a time check.
   */
  export function prepareSuperposeMinimumJerkPosition(
    units: readonly IAutoMovieSuperposeMinimumJerk.IUnit[],
  ): (origin: IAutoMovieVector3, t: number) => IAutoMovieVector3 {
    const prepared: readonly {
      displacement: IAutoMovieVector3;
      ratio: (t: number) => number;
    }[] = units.map(
      (
        unit: IAutoMovieSuperposeMinimumJerk.IUnit,
      ): { displacement: IAutoMovieVector3; ratio: (t: number) => number } => ({
        displacement: unit.displacement,
        ratio: prepareUnitRatio(unit),
      }),
    );
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    return (origin: IAutoMovieVector3, t: number): IAutoMovieVector3 => {
      const position: IAutoMovieVector3 = { ...origin };
      for (const { displacement, ratio } of prepared) {
        const s: number = share(ratio(t));
        position.x += displacement.x * s;
        position.y += displacement.y * s;
        position.z += displacement.z * s;
      }
      return position;
    };
  }

  /**
   * Integrate a trajectory once and read it by time.
   *
   * Fixed steps use fourth-order Runge–Kutta and Runge–Kutta–Munthe–Kaas for
   * orientation. Cubic Hermite interpolation uses retained states and endpoint
   * rates, including body-frame angular rates. The final step reaches the
   * requested end or an admitted event and may be shorter than the nominal step.
   *
   * An exact interior knot selects the following fixed interval. At or beyond
   * the trajectory's end, `interval(t)` selects the last retained interval.
   * Before the start it selects the first. Each read copies all four endpoint
   * vectors. State and orientation reads hold the nearer endpoint outside
   * the solved range and return independent records. Orientation-only reads
   * skip the vector state.
   *
   * Adaptive steps use Dormand–Prince 5(4) with a quartic continuous extension.
   * `rotationDefect` uses the paired quintics of Enright and Hayes and controls
   * the larger of the endpoint RMS and sampled physical estimates. The
   * controller uses these estimates on each attempted step.
   *
   * @throws {Error} For invalid integration bounds, step, tolerance, partition,
   *   error scope, defect mode or rate shape. Also throws for an empty state,
   *   an unsafe fixed step count, a negative defect or exhausted adaptive time
   *   resolution or step attempts. Errors thrown by the model propagate.
   */
  export function integrateMotionTrajectory(
    props: IAutoMovieIntegrateMotionTrajectory.IProps,
  ): IAutoMovieIntegrateMotionTrajectory.ITrajectory {
    return integrateMotionTrajectoryDynamics(props);
  }

  /** Return the default fixed integration step in seconds. */
  export function integrateMotionTrajectoryStep(): number {
    return MOTION_TRAJECTORY_INTEGRATION_STEP;
  }

  /** The actual fixed Hermite knot data retained by an integrated trajectory. */
  export type IInterval = IAutoMovieMotionTrajectoryInterval;

  /**
   * Bake an admitted in-place gait along an authored world XZ polyline.
   *
   * Supply a finite positive speed in m/s and gait duration in seconds. The
   * corner blend width is a finite nonnegative distance in metres. It defaults
   * to 0.5 m, and zero disables blending. Ground supplies Y independently of
   * waypoint height. Whole gait cycles determine the exact-arrival duration.
   * Facing follows the tangent through the shortest turn and carries the gait's
   * local root offsets with it.
   *
   * Throws for invalid timing, an unrepresentable baked duration, or a path
   * without a usable stretch between adjacent waypoints.
   */
  export function followPathMotion(
    props: IAutoMovieFollowPathMotion.IProps,
  ): IAutoMoviePathLocomotion {
    const turnWindow: number = props.turnWindow ?? DEFAULT_TURN_WINDOW;
    if (props.speed <= 0) throw new Error("path speed must be positive");
    if (props.gait.duration <= 0)
      throw new Error("path gait duration must be positive");
    if (turnWindow < 0)
      throw new Error("path turn window must be non-negative");

    const segments: ISegment[] = buildSegments(props.waypoints);
    const last: ISegment = segments[segments.length - 1]!;
    const length: number = last.from + last.length;
    const cycles: number = Math.max(
      1,
      Math.round(length / (props.speed * props.gait.duration)),
    );
    const duration: number = cycles * props.gait.duration;
    if (duration <= 0) throw new Error("path duration must be positive");
    // Detects arithmetic overflow of the baked cycle count, not an invalid input.
    if (duration === Infinity)
      throw new Error("path duration overflows binary64");
    const speed: number = length / duration;
    const locate: (s: number) => number = prepareSegmentIndex(segments);
    const yaws: readonly ((s: number) => number)[] = prepareYaws(
      segments,
      cornerHalfWindows(segments, turnWindow),
    );
    const groundHeight: (x: number, z: number) => number = prepareGroundHeight(
      props.ground,
    );
    const yawRotation: (angleDeg: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(WORLD_UP);

    const keyframes: IAutoMovieKeyframe[] = [];
    const frames: IAutoMoviePathFrame[] = [];
    for (let c: number = 0; c < cycles; ++c)
      for (const k of props.gait.keyframes) {
        // drop the duplicate seam keyframe (a later cycle's time:0) so times stay
        // strictly increasing: the prior cycle's final frame covers the pose,
        // but the seam carries the incoming cycle's first-segment easing (#1012)
        if (c > 0 && k.time === 0) {
          const seam: IAutoMovieKeyframe = keyframes[keyframes.length - 1]!;
          keyframes[keyframes.length - 1] = {
            ...seam,
            easing: k.easing,
            bezier: k.bezier,
          };
          continue;
        }
        const time: number = c * props.gait.duration + k.time;
        const s: number = Math.min(length, speed * time);
        const index: number = locate(s);
        const seg: ISegment = segments[index]!;
        const x: number = seg.x + seg.dirX * (s - seg.from);
        const z: number = seg.z + seg.dirZ * (s - seg.from);
        const y: number = groundHeight(x, z);
        const yawDeg: number = yaws[index]!(s);
        const facing: IAutoMovieQuaternion = yawRotation(yawDeg);
        const baseRoot: IAutoMovieKeyframe["pose"]["root"] = k.pose.root;
        frames.push({
          time,
          position: { x, y, z },
          yawDeg,
          tangent: {
            x: Math.sin(yawDeg * DEG2RAD),
            y: 0,
            z: Math.cos(yawDeg * DEG2RAD),
          },
        });
        // The gait's own root (a bob or sway) is model-frame data; rotate it by
        // the path facing before adding the world path position (#1012).
        const baseTranslation: IAutoMovieVector3 | undefined =
          baseRoot === null
            ? undefined
            : AutoMovieEngineQuaternion.rotateVector(
                facing,
                baseRoot.translation,
              );
        keyframes.push({
          ...k,
          time,
          pose: {
            ...k.pose,
            root: {
              translation: {
                x: (baseTranslation?.x ?? 0) + x,
                y: (baseTranslation?.y ?? 0) + y,
                z: (baseTranslation?.z ?? 0) + z,
              },
              rotation: AutoMovieEngineQuaternion.multiply(
                facing,
                baseRoot?.rotation ?? IDENTITY_ROT,
              ),
              scale: baseRoot?.scale ?? { ...IDENTITY_SCALE },
            },
          },
        });
      }

    return {
      motion: {
        id: props.id,
        skeleton: props.gait.skeleton,
        duration,
        loop: "none",
        keyframes,
        // The path bake repeats the gait cycle continuously (phase never resets
        // across corners), so the composite's stride clock is the gait's own.
        gaitCycle: props.gait.gaitCycle ?? {
          period: props.gait.duration,
          phaseAt: 0,
        },
      },
      frames,
      length,
      speed,
      cycles,
    };
  }

  /**
   * Multiply an admitted clip's seconds clock by a positive factor. Keyframe
   * times, duration and optional stride period/phase scale together; pose and
   * expression values are borrowed and unchanged.
   */
  export function timeScaleMotion(
    clip: IAutoMovieMotion,
    k: number,
  ): IAutoMovieMotion {
    return {
      ...clip,
      duration: clip.duration * k,
      keyframes: clip.keyframes.map(
        (
          kf: IAutoMovieKeyframe,
        ): {
          time: number;
          pose: IAutoMoviePose;
          expression: IAutoMovieExpression | null;
          easing: AutoMovieEasing;
          bezier: [number, number, number, number] | null;
        } => ({ ...kf, time: kf.time * k }),
      ),
      ...(clip.gaitCycle === null || clip.gaitCycle === undefined
        ? {}
        : {
            gaitCycle: {
              period: clip.gaitCycle.period * k,
              phaseAt: clip.gaitCycle.phaseAt * k,
            },
          }),
    };
  }

  /**
   * Repeat an admitted in-place clip a positive safe-integer number of cycles
   * and add velocity times global seconds to its root. Velocity uses the
   * receiving motion's metre frame, not necessarily the final staged world
   * frame; optional facing rotates base root translation and orientation.
   */
  export function travelMotion(
    id: string,
    base: IAutoMovieMotion,
    cycles: number,
    velocity: IAutoMovieVector3,
    facing?: IAutoMovieQuaternion,
  ): IAutoMovieMotion {
    if (cycles < 1) throw new Error("travel cycles must be a positive integer");
    const duration: number = cycles * base.duration;
    if (duration <= 0) throw new Error("travel duration must be positive");

    const keyframes: IAutoMovieKeyframe[] = [];
    for (let c: number = 0; c < cycles; ++c) {
      for (const k of base.keyframes) {
        // drop the duplicate seam keyframe (a later cycle's time:0) so times stay
        // strictly increasing, the prior cycle's final frame covers the pose,
        // but the seam must carry the INCOMING cycle's first-segment easing
        // (sampleMotion eases each segment from its starting keyframe, #1012)
        if (c > 0 && k.time === 0) {
          const seam: IAutoMovieKeyframe = keyframes[keyframes.length - 1]!;
          keyframes[keyframes.length - 1] = {
            ...seam,
            easing: k.easing,
            bezier: k.bezier,
          };
          continue;
        }
        const time: number = c * base.duration + k.time;
        if (
          keyframes.length > 0 &&
          time <= keyframes[keyframes.length - 1]!.time
        )
          throw new Error("travel keyframe times must advance");
        const baseRoot: IAutoMovieTransform | null = k.pose.root;
        // The base root (a bob or sway) lives in the model frame; under a
        // facing turn it must rotate with the body before the world travel is
        // added, or a lateral sway would stay world-axis-aligned (#1012).
        const baseTranslation: IAutoMovieVector3 | undefined =
          facing === undefined || baseRoot === null
            ? baseRoot?.translation
            : AutoMovieEngineQuaternion.rotateVector(
                facing,
                baseRoot.translation,
              );
        const translation: IAutoMovieVector3 = {
          x: (baseTranslation?.x ?? 0) + velocity.x * time,
          y: (baseTranslation?.y ?? 0) + velocity.y * time,
          z: (baseTranslation?.z ?? 0) + velocity.z * time,
        };
        keyframes.push({
          ...k,
          time,
          pose: {
            ...k.pose,
            root: {
              translation,
              rotation:
                facing === undefined
                  ? (baseRoot?.rotation ?? { ...IDENTITY_ROT })
                  : AutoMovieEngineQuaternion.multiply(
                      facing,
                      baseRoot?.rotation ?? IDENTITY_ROT,
                    ),
              scale: baseRoot?.scale ?? { ...IDENTITY_SCALE },
            },
          },
        });
      }
    }
    return {
      id,
      skeleton: base.skeleton,
      duration,
      loop: "none",
      keyframes,
      // Travel repeats the base cyclically, so the composite's stride clock is
      // the base's own: carry its cycle, or stamp one from the repeated base (a
      // hand-authored loop clip is still a cycle of its own duration).
      gaitCycle: base.gaitCycle ?? { period: base.duration, phaseAt: 0 },
    };
  }

  /**
   * Warp a motion's root so it arrives at a different place and heading by a
   * named instant, leaving the motion's own shape intact.
   *
   * Motion warping (Witkin and Popović, SIGGRAPH 1995) adds a smooth
   * displacement map to a clip so it meets new keyframe constraints. Here the
   * displacement (`translation`, metres, and `yaw`, degrees about +Y) is spread
   * over `[start, end]` seconds by the minimum-jerk profile, so the warp adds
   * no velocity or acceleration discontinuity at either end of the window;
   * before the window the root is the source's, after it the full displacement
   * holds. The yaw turns the root about +Y in the parent frame before the
   * translation is added.
   *
   * @param warp The displacement and its window.
   * @returns A reader of the warped root by the source root at `t` seconds.
   */
  export function prepareWarpRoot(
    warp: IAutoMovieWarpRoot.IWarp,
  ): (root: IAutoMovieTransform, t: number) => IAutoMovieTransform {
    if (warp.end <= warp.start)
      return (): never => {
      throw new Error("A root warp window moves forward");
    };
    const weightAt: (t: number) => number =
      AutoMovieEngineMotionWarp.prepareShare(warp.start, warp.end);
    const apply: (
      point: IAutoMovieVector3,
      weight: number,
    ) => IAutoMovieVector3 = AutoMovieEngineMotionWarp.prepareApply(warp);
    const rotate: (
      rotation: IAutoMovieQuaternion,
      weight: number,
    ) => IAutoMovieQuaternion = AutoMovieEngineMotionWarp.prepareRotate(warp);
    return (root: IAutoMovieTransform, t: number): IAutoMovieTransform => {
      const weight: number = weightAt(t);
      return {
        translation: apply(root.translation, weight),
        rotation: rotate(root.rotation, weight),
        scale: root.scale,
      };
    };
  }

  /**
   * Carry an admitted gait over a positive metre distance in a nonzero
   * direction at a requested positive speed. Whole cycles determine duration; a
   * trip shorter than half a nominal stride compresses one cycle, and optional
   * faceTravel aligns model +Z with the horizontal heading.
   */
  export function locomoteMotion(
    id: string,
    gait: IAutoMovieMotion,
    distance: number,
    speed: number,
    direction: IAutoMovieVector3,
    faceTravel: boolean = false,
  ): IAutoMovieMotion {
    if (distance <= 0) throw new Error("locomote distance must be positive");
    if (speed <= 0) throw new Error("locomote speed must be positive");
    if (gait.duration <= 0)
      throw new Error("locomote gait duration must be positive");
    const directionLength: number = AutoMovieEngineVector3.length(direction);
    if (directionLength === 0)
      throw new Error("locomote direction must be non-zero");

    const quantized: number = distance / (speed * gait.duration);
    const cycles: number = Math.max(1, Math.round(quantized));
    // Whole-cycle quantization bounds the effective speed at ½×nominal
    // everywhere EXCEPT the min-1-cycle clamp, where a shrinking distance made
    // slow-motion unbounded: a 0.1 m walk over a full 1 s cycle skated at
    // 0.1 m/s with full-rate leg swing (#1065). Hold the same ½ floor there by
    // COMPRESSING the single cycle (a quick, short step): the whole cycle
    // still plays, so loop continuity and exact arrival are untouched.
    const base: IAutoMovieMotion =
      quantized < 0.5
        ? AutoMovieEngineMotionTrajectory.timeScaleMotion(gait, quantized / 0.5)
        : gait;
    const heading: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      direction,
      1 / directionLength,
    );
    // Whole cycles quantize the clip length; snap the baked velocity so the
    // clip arrives at exactly `distance` (followPathMotion's policy). Baking
    // the requested speed verbatim would travel speed×cycles×duration and miss
    // the destination by up to half a stride.
    const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      heading,
      distance / (cycles * base.duration),
    );
    const facing: IAutoMovieQuaternion | undefined = faceTravel
      ? AutoMovieEngineQuaternion.prepareAxisAngle(WORLD_UP)(
          (Math.atan2(heading.x, heading.z) * 180) / Math.PI,
        )
      : undefined;
    return AutoMovieEngineMotionTrajectory.travelMotion(
      id,
      base,
      cycles,
      velocity,
      facing,
    );
  }

  /**
   * Classify an admitted root displacement in metres into no travel,
   * vertical-only travel or ground-plan travel using the shared locomotion
   * epsilon.
   */
  export function classifyLocomoteGroundDisplacement(
    displacement: IAutoMovieVector3,
  ): IAutoMovieClassifyLocomoteGroundDisplacement.IResult {
    const groundDistance: number = Math.hypot(displacement.x, displacement.z);
    const travelDistance: number = Math.hypot(
      displacement.x,
      displacement.y,
      displacement.z,
    );
    const alreadyThere: boolean =
      travelDistance < AutoMovieEngineLocomoteGroundEpsilon;
    return {
      groundDistance,
      travelDistance,
      alreadyThere,
      verticalOnly:
        alreadyThere === false &&
        groundDistance < AutoMovieEngineLocomoteGroundEpsilon,
    };
  }
}

/*
 * The phases that reach a new maximum and their endpoints: a hold repeats an
 * endpoint, and roundoff can make a nominally empty cruise end before its
 * acceleration phase.
 */
function reachingPhases(all: readonly number[]): IReaching {
  const ends: number[] = [];
  const phases: number[] = [];
  for (const [index, end] of all.entries()) {
    const previous: number | undefined = ends[ends.length - 1];
    if (Number.isNaN(end) || (previous !== undefined && end <= previous))
      continue;
    ends.push(end);
    phases.push(index);
  }
  return { ends, phases };
}

/*
 * Increasing endpoints and the phase that reaches each.
 */
interface IReaching {
  ends: readonly number[];
  phases: readonly number[];
}

/*
 * Distance and speed inside one phase at a second.
 */
interface IMoving {
  (t: number): Omit<IAutoMovieSpeedProfile.IState, "acceleration">;
}

/*
 * A reader of the distance and speed inside a phase. Braking is read back from
 * where the phase ends: its speed there is `speed`, its rate minus
 * `acceleration`.
 */
function prepareMoving(phase: IAutoMovieSpeedProfile.IPhase): IMoving {
  if (phase.anchor === "end") {
    const rate: number = -phase.acceleration;
    return (t: number): Omit<IAutoMovieSpeedProfile.IState, "acceleration"> => {
      const left: number = phase.end - t;
      return {
        distance: phase.to - (phase.speed * left + (rate * left * left) / 2),
        speed: phase.speed + rate * left,
      };
    };
  }
  return (t: number): Omit<IAutoMovieSpeedProfile.IState, "acceleration"> => {
    const into: number = t - phase.start;
    return {
      distance:
        phase.from +
        phase.speed * into +
        (phase.acceleration * into * into) / 2,
      speed: phase.speed + phase.acceleration * into,
    };
  };
}

/*
 * A reader of the second a distance inside a phase is reached.
 */
function prepareArrival(
  phase: IAutoMovieSpeedProfile.IPhase,
): (distance: number) => number {
  if (phase.to === phase.from) return (): number => phase.start;
  if (phase.anchor === "end") {
    const rate: number = -phase.acceleration;
    const twice: number = 2 * rate;
    const square: number = phase.speed * phase.speed;
    return phase.speed === 0
      ? (distance: number): number =>
          phase.end - Math.sqrt((2 * (phase.to - distance)) / rate)
      : (distance: number): number => {
          const left: number = phase.to - distance;
          return (
            phase.end -
            (2 * left) / (phase.speed + Math.sqrt(square + twice * left))
          );
        };
  }
  if (phase.acceleration === 0)
    return (distance: number): number =>
      phase.start + (distance - phase.from) / phase.speed;
  if (phase.speed === 0)
    return (distance: number): number =>
      phase.start +
      Math.sqrt((2 * (distance - phase.from)) / phase.acceleration);
  const square: number = phase.speed * phase.speed;
  const twice: number = 2 * phase.acceleration;
  return (distance: number): number => {
    const into: number = distance - phase.from;
    return (
      phase.start +
      (2 * into) /
        (phase.speed + Math.sqrt(Math.max(0, square + twice * into)))
    );
  };
}

/*
 * A superposed unit with its length, the square of it and its ratio reader.
 */
interface IPreparedUnit {
  displacement: IAutoMovieVector3;
  duration: number;
  square: number;
  ratio: (t: number) => number;
}

/*
 * A reader of a unit's ratio at a second, or of its refusal.
 */
function prepareUnitRatio({
  start,
  end,
}: IAutoMovieSuperposeMinimumJerk.IUnit): (t: number) => number {
  const duration: number = end - start;
  if (duration <= 0)
    return (): never => {
    throw new Error("A minimum-jerk unit's duration is positive");
  };
  return (t: number): number => (t - start) / duration;
}

const IDENTITY_ROT: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

const IDENTITY_SCALE: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };

const WORLD_UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

const RAD2DEG: number = 180 / Math.PI;

const DEG2RAD: number = Math.PI / 180;

const MIN_SEGMENT: number = 1e-9;

const DEFAULT_TURN_WINDOW: number = 0.5;

/*
 * One straight XZ stretch of the polyline, arc-length addressed.
 */
interface ISegment {
  /*
   * Start of the stretch on the ground plan.
   */
  x: number;
  z: number;

  /*
   * Unit XZ direction.
   */
  dirX: number;
  dirZ: number;

  /*
   * Facing of this stretch, degrees about +Y.
   */
  yawDeg: number;

  /*
   * Stretch length, meters.
   */
  length: number;

  /*
   * Cumulative arc length at the stretch start.
   */
  from: number;
}

/*
 * Validate the waypoints and cut them into arc-length-addressed stretches.
 */
function buildSegments(waypoints: readonly IAutoMovieVector3[]): ISegment[] {
  if (waypoints.length < 2)
    throw new Error("path needs at least two waypoints");
  const segments: ISegment[] = [];
  let from: number = 0;
  for (let i: number = 0; i + 1 < waypoints.length; ++i) {
    const dx: number = waypoints[i + 1]!.x - waypoints[i]!.x;
    const dz: number = waypoints[i + 1]!.z - waypoints[i]!.z;
    const stretch: number = Math.hypot(dx, dz);
    if (stretch <= MIN_SEGMENT)
      throw new Error(`path waypoints ${i} and ${i + 1} coincide in XZ`);
    const end: number = from + stretch;
    if (end <= from)
      throw new Error(`path stretch ${i} must advance the arc length`);
    segments.push({
      x: waypoints[i]!.x,
      z: waypoints[i]!.z,
      dirX: dx / stretch,
      dirZ: dz / stretch,
      yawDeg: Math.atan2(dx, dz) * RAD2DEG,
      length: stretch,
      from,
    });
    from = end;
  }
  return segments;
}

/*
 * Half-width of the yaw blend at each corner (indexed by the segment the corner
 * starts): capped so adjacent corners' windows never overlap past a stretch
 * midpoint. Index 0 (the path start) has no corner.
 */
function cornerHalfWindows(
  segments: readonly ISegment[],
  turnWindow: number,
): number[] {
  const halves: number[] = [0];
  for (let i: number = 1; i < segments.length; ++i)
    halves.push(
      Math.min(
        turnWindow / 2,
        segments[i - 1]!.length / 2,
        segments[i]!.length / 2,
      ),
    );
  return halves;
}

/*
 * A reader of the stretch containing arc length `s`; boundaries go to the
 * earlier one.
 */
function prepareSegmentIndex(
  segments: readonly ISegment[],
): (s: number) => number {
  const last: ISegment = segments[segments.length - 1]!;
  const length: number = last.from + last.length;
  const locate: (s: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      segments.length + 1,
      (index: number): number =>
        index === 0
          ? 0
          : segments[index - 1]!.from + segments[index - 1]!.length,
      "previous",
    );
  return (s: number): number =>
    s <= 0 ? 0 : s >= length ? segments.length - 1 : locate(s);
}

/*
 * Each stretch's reader of the facing at arc length `s`, linearly blended inside
 * a corner window.
 */
function prepareYaws(
  segments: readonly ISegment[],
  halfWindows: readonly number[],
): readonly ((s: number) => number)[] {
  const corners: readonly (ICorner | undefined)[] = segments.map(
    (seg: ISegment, k: number): ICorner | undefined => {
      const half: number = halfWindows[k]!;
      if (k === 0 || !(half > 0)) return undefined;
      const before: ISegment = segments[k - 1]!;
      return {
        half,
        blend: prepareBlendYaw(before.yawDeg, seg.yawDeg),
      };
    },
  );
  return segments.map((seg: ISegment, k: number): ((s: number) => number) => {
    const entry: ICorner | undefined = corners[k];
    const exit: ICorner | undefined = corners[k + 1];
    const end: number = seg.from + seg.length;
    return (s: number): number =>
      exit !== undefined && s >= end - exit.half
        ? exit.blend((s - (end - exit.half)) / (2 * exit.half))
        : entry !== undefined && s < seg.from + entry.half
          ? entry.blend((s - (seg.from - entry.half)) / (2 * entry.half))
          : seg.yawDeg;
  });
}

/*
 * A corner's half window and its facing by the window's ratio.
 */
interface ICorner {
  half: number;
  blend: (u: number) => number;
}

/*
 * Blend from `a` toward `b` (degrees) along the shortest angular arc.
 */
function prepareBlendYaw(a: number, b: number): (u: number) => number {
  const arc: number = ((((b - a) % 360) + 540) % 360) - 180;
  return (u: number): number => a + arc * u;
}

/*
 * A reader of the ground height at a plan point: scalar plane, callback, or
 * flat 0.
 */
function prepareGroundHeight(
  ground: AutoMoviePathGround | undefined,
): (x: number, z: number) => number {
  if (ground === undefined) return (): number => 0;
  if (typeof ground === "number") return (): number => ground;
  return ground;
}
