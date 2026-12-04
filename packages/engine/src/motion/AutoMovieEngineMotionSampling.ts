import {
  AutoMovieArkitChannel,
  AutoMovieExpressionPreset,
  AutoMovieHumanoidBone,
  IAutoMovieBlendshapeChannel,
  IAutoMovieExpression,
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
  IAutoMovieMotion,
  IAutoMoviePose,
  IAutoMovieTransform,
  type AutoMovieEasing,
  type AutoMovieMotionLoop,
  type AutoMovieMotionSampleSide,
  type IAutoMovieInertializeOffset,
  type IAutoMovieMinimumJerk,
  type IAutoMovieMotionFrameSample,
  type IAutoMovieMotionInterval,
  type IAutoMovieMotionPreparationSuccess,
  type IAutoMovieMotionSample,
  type IAutoMovieMotionTimePlacement,
  type IAutoMoviePoseJointCodec,
  type IAutoMoviePoseLayer,
  type IAutoMoviePoseRig,
  type IAutoMoviePoseState,
  type IAutoMovieQuaternion,
  type IAutoMovieRandom,
  type IAutoMovieRigidTransform,
  type IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineBoneNames } from "../kinematics/AutoMovieEngineBoneNames";
import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineTransform } from "../math/AutoMovieEngineTransform";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { readRotationVectorExponential } from "../internal/rotation/readRotationVectorExponential";
import { AutoMovieEngineRomTolerance } from "../rom/AutoMovieEngineRomTolerance";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";
import { SeededSmoothNoiseInternal } from "./internal/SeededSmoothNoiseInternal";
import { prepareCarriedClockShare } from "./internal/prepareCarriedClockShare";

/** Public operations for Auto Movie Engine Motion Sampling. */
export namespace AutoMovieEngineMotionSampling {
  /** Bind exact half-open membership on one clock. */
  export function prepareContains(
    interval: IAutoMovieMotionInterval,
  ): (t: number) => boolean {
    const { start, end }: IAutoMovieMotionInterval = interval;
    return (t: number): boolean => start <= t && t < end;
  }

  /** Compose placements from source to middle to parent. */
  export function composeTimePlacement(
    outer: IAutoMovieMotionTimePlacement,
    inner: IAutoMovieMotionTimePlacement,
  ): IAutoMovieMotionTimePlacement {
    return {
      offset: outer.offset + outer.scale * inner.offset,
      scale: outer.scale * inner.scale,
    };
  }

  /** A constraint on the source clock, its placement or its window. */
  export type PlaybackTimeFailure = "interval" | "scale" | "loop";

  /** Select a source-side reader before sampling parent seconds. */
  export interface IBindPlaybackSide {
    (side: AutoMovieMotionSampleSide): (t: number) => IPlaybackSecond;
  }

  /** Source domain and presentation in parent seconds. */
  export interface IPlaybackTime {
    readonly source: IAutoMovieMotionInterval;
    readonly placement: IAutoMovieMotionTimePlacement;
    readonly loop: AutoMovieMotionLoop;

    /** Display window with a separately readable closing instant. */
    readonly parent: IAutoMovieMotionInterval;

    /** Approach for a point window, with `"after"` as the default. */
    readonly pointSide?: "before" | "after";
  }

  /** Selected source state and clock differential. */
  export interface IPlaybackSecond {
    readonly time: number;
    readonly side: AutoMovieMotionSampleSide;

    /**
     * Source seconds per parent second, zero on a hold. Undefined when the
     * requested two-sided differential crosses a clock boundary.
     */
    readonly rate: number | undefined;
  }

  /**
   * Prepare a playback clock before choosing an approach side.
   *
   * The initial and final instants pin the interior approach of the window.
   * Use finite queries on an unbounded periodic clock. The source reader owns
   * its value and any derivative at the selected time and side.
   */
  export function preparePlaybackTime(
    props: IPlaybackTime,
  ):
    | IAutoMovieMotionPreparationSuccess<IBindPlaybackSide>
    | IAutoMovieEngineRefusal<PlaybackTimeFailure> {
    const prepared: ReturnType<typeof preparePlaybackClock> =
      preparePlaybackClock(props);
    if (!prepared.success) return prepared;
    const clock: IPlaybackClock = prepared.value;
    const { start, end }: IAutoMovieMotionInterval = clock.parent;
    if (start === end || clock.source.start === clock.source.end) {
      const held: IPlaybackSecond = {
        ...clock.bind(clock.pointSide)(start),
        rate: 0,
      };
      const read: PlaybackRead = (): IPlaybackSecond => held;
      return { success: true, value: (): PlaybackRead => read };
    }
    const opening: IPlaybackBoundary | undefined =
      start > -Infinity
        ? playbackBoundary(clock.bind("after")(start))
        : undefined;
    const closing: IPlaybackBoundary | undefined =
      end < Infinity ? playbackBoundary(clock.bind("before")(end)) : undefined;
    if (opening === undefined && closing === undefined)
      return { success: true, value: clock.bind };
    return {
      success: true,
      value: (side: AutoMovieMotionSampleSide): PlaybackRead => {
        const read: PlaybackRead = clock.bind(side);
        const atStart: IPlaybackSecond | undefined =
          opening?.[
            side === "after" ? "inward" : side === "both" ? "both" : "held"
          ];
        const atEnd: IPlaybackSecond | undefined =
          closing?.[
            side === "before" ? "inward" : side === "both" ? "both" : "held"
          ];
        return (t: number): IPlaybackSecond => {
          if (t <= start && opening !== undefined)
            return t === start ? atStart! : opening.held;
          if (t >= end && closing !== undefined)
            return t === end ? atEnd! : closing.held;
          return read(t);
        };
      },
    };
  }

  /**
   * Prepare the quintic displacement per unit initial velocity.
   *
   * Read at seconds since the cut to get a displacement factor in seconds.
   * The right-hand limits at the cut are unit slope and zero acceleration.
   * At a finite end, both derivatives are zero. The factor is zero before
   * and at the cut and from the finite end onward.
   *
   * @param duration Carry time in seconds. Infinity keeps the unit slope
   *   after the cut.
   * @throws {Error} When reading a carry prepared with a nonpositive duration.
   */
  export function prepareCarriedRate(duration: number): (t: number) => number {
    const remaining: (t: number) => number = prepareCarriedClockShare(
      duration,
      "rate",
    );
    return (t: number): number => {
      const elapsed: number = Math.max(0, t);
      const rest: number = remaining(elapsed);
      if (rest === 0) return 0;
      // D u (1 - u)^3 (1 + 3 u), with elapsed = D u and rest = 1 - u.
      return elapsed * (rest * rest * rest * (4 - 3 * rest));
    };
  }

  /**
   * Return the peak of {@link prepareCarriedRate} divided by its finite duration.
   *
   * The peak occurs one third of the way through the carry.
   */
  export function carriedRatePeak(): number {
    return 16 / 81;
  }

  /**
   * Prepare the quintic displacement per unit initial acceleration.
   *
   * Read at seconds since the cut to get a displacement factor in seconds
   * squared. The right-hand limits at the cut are zero slope and unit acceleration.
   * At a finite end, both derivatives are zero. The factor is zero before
   * and at the cut and from the finite end onward.
   *
   * @param duration Carry time in seconds. Infinity keeps the unit acceleration
   *   after the cut.
   * @throws {Error} When reading a carry prepared with a nonpositive duration.
   */
  export function prepareCarriedAcceleration(
    duration: number,
  ): (t: number) => number {
    const remaining: (t: number) => number = prepareCarriedClockShare(
      duration,
      "acceleration",
    );
    return (t: number): number => {
      const elapsed: number = Math.max(0, t);
      const rest: number = remaining(elapsed);
      if (rest === 0) return 0;
      // Split elapsed^2 rest^3 / 2 so only the final product can overflow.
      const scaled: number = elapsed * rest;
      return (scaled * rest) * (scaled / 2);
    };
  }

  /**
   * Return the peak of {@link prepareCarriedAcceleration} divided by its
   * squared finite duration.
   *
   * The peak occurs two fifths of the way through the carry.
   */
  export function carriedAccelerationPeak(): number {
    return 54 / 3125;
  }

  /**
   * Prepare deterministic seeded smooth variation over one fixed action window,
   * by the window's ratio. It vanishes with its first two derivatives at both
   * endpoints.
   */
  export function prepareSeededSmoothNoise(
    random: IAutoMovieRandom,
    duration: number,
    maxFrequency: number,
    terms: number = 4,
  ): (ratio: number) => number {
    SeededSmoothNoiseInternal.admit(duration, maxFrequency, terms);
    const rates: number[] = [];
    const phases: number[] = [];
    for (let k: number = 0; k < terms; ++k) {
      const frequency: number =
        maxFrequency * (0.3 + 0.7 * random.float(2 * k));
      rates.push(2 * Math.PI * frequency);
      phases.push(2 * Math.PI * random.float(2 * k + 1));
    }
    const oscillations: ((u: number) => number)[] = rates.map(
      (rate: number, k: number): ((u: number) => number) =>
        SeededSmoothNoiseInternal.prepareOscillation(rate, phases[k]!, duration),
    );
    const windowed: (sum: number, u: number) => number =
      SeededSmoothNoiseInternal.prepareWindowed(Math.sqrt(terms));
    return (ratio: number): number => {
      if (ratio <= 0 || ratio >= 1) return 0;
      let sum: number = 0;
      for (let k: number = 0; k < terms; ++k) sum += oscillations[k]!(ratio);
      return windowed(sum, ratio);
    };
  }

  /**
   * Prepare a pose and its rate of change at one instant, read from the pure
   * function of time that produces it.
   *
   * Read from both sides, the rate is the symmetric difference `(f(t + h) - f(t -
   * h)) / 2h` of every clinical angle and of the root translation, and the root's
   * angular velocity is the rotation vector of `q(t + h) q(t - h)^-1` over `2h`.
   * A motion that only exists on one side of the instant (the action a cut ends,
   * the action a cut begins) is read from that side alone, by the three-point
   * difference `s (-3 f(t) + 4 f(t + s h) - f(t + 2 s h)) / 2h` with `s` the
   * side's sign, the rotation vectors taken from `q(t)`: a symmetric difference
   * would average the motion's rate with whatever its function returns across the
   * instant. Differencing the source function, never emitted frames, keeps the
   * estimate free of the frame grid: either difference is second order, its error
   * `O(h^2)` times the third derivative. An angle absent from a sample counts as
   * zero, its clinical neutral.
   *
   * Each joint's angular velocity (`spins`) is read the way the root's is, from
   * the rotation vectors of its articulation at the same samples
   * (AutoMovieEngineKinematics.preparePoseJointCodec), never from the angle
   * rates: at an angle chart's gimbal the angle rates of a smooth rotation are
   * unbounded, while its angular velocity is not.
   *
   * A pose whose limbs are fitted to targets carries each fit's resolution into
   * the difference, divided by `h`. With `continued`, the rate is read from the
   * instant's own fits continued to its neighbours (each seeded with the
   * instant's choice and refined to samplePoseVelocity.tolerance,
   * `IAutoMovieSwivelNear`), the instant's sample included, while the pose
   * returned is still `sample`'s: the difference then sees the motion, not the
   * fits' resolution, and a fit whose best basin changes inside the step is read
   * on the branch the instant is on.
   *
   * @param codec The codec of the rig the joints' angles are read through for
   *   `spins`.
   * @param step The difference interval `h`, seconds; 1 ms by default.
   * @param side Which side of the instant the motion is read from: both by
   *   default.
   * @returns The reader of the pose as a pure function of seconds, the instant,
   *   and the pose as a pure function of seconds with every fit continued from
   *   the instant's, the rate's samples, `sample` when omitted: the pose at the
   *   instant and its velocity.
   */
  export function prepareSamplePoseVelocity(
    codec: IAutoMoviePoseJointCodec.ICodec,
    step: number = 1e-3,
    side: AutoMovieMotionSampleSide = "both",
  ): (
    sample: (t: number) => IAutoMoviePose,
    t: number,
    continued?: (t: number) => IAutoMoviePose,
  ) => IAutoMoviePoseState {
    if (step <= 0) throw new Error("A velocity step is positive");
    // The weights of the difference `(near * f(a) + far * f(b) + here * f(t)) /
    // 2h`.
    const both: boolean = side === "both";
    const sign: number = side === "before" ? -1 : 1;
    const near: number = both ? 1 : 4 * sign;
    const far: number = both ? -1 : -sign;
    const here: number = both ? 0 : -3 * sign;
    const span: number = 2 * step;
    function rate(x: number, y: number, z: number): number {
      return (near * x + far * y + here * z) / span;
    }
    return (
      sample: (t: number) => IAutoMoviePose,
      t: number,
      continued?: (t: number) => IAutoMoviePose,
    ): IAutoMoviePoseState => {
      const pose: IAutoMoviePose = sample(t);

      // The rate's samples: the instant and two beside it, continued from the
      // instant's fits when `continued` is given.
      const read: (t: number) => IAutoMoviePose = continued ?? sample;
      const instant: IAutoMoviePose =
        continued === undefined ? pose : continued(t);
      const a: IAutoMoviePose = read(t + sign * step);
      const b: IAutoMoviePose = read(both ? t - step : t + 2 * sign * step);
      const posedA: IPosed = posed(a);
      const posedB: IPosed = posed(b);
      const posedInstant: IPosed = posed(instant);
      const joints: ([number, number, number] | undefined)[] = [];
      // Joint spins: the rotation vectors of each articulation at the two
      // samples beside the instant, from the same origin sample as the root's
      // below.
      const spins: (IAutoMovieVector3 | undefined)[] = [];
      for (const index of [
        ...posedA.order,
        ...posedB.order,
        ...posedInstant.order,
      ]) {
        if (joints[index] !== undefined) continue;
        const x: Angles = posedA.angles[index] ?? NEUTRAL;
        const y: Angles = posedB.angles[index] ?? NEUTRAL;
        const z: Angles = posedInstant.angles[index] ?? NEUTRAL;
        joints[index] = [
          rate(x[0], y[0], z[0]),
          rate(x[1], y[1], z[1]),
          rate(x[2], y[2], z[2]),
        ];
        const origin: IAutoMovieQuaternion = codec.rotation(
          index,
          both ? y : z,
        );
        const spin: (rotation: IAutoMovieQuaternion) => IAutoMovieVector3 =
          prepareSpin(AutoMovieEngineQuaternion.inverse(origin));
        const sa: IAutoMovieVector3 = spin(codec.rotation(index, x));
        const sb: IAutoMovieVector3 = spin(
          both ? origin : codec.rotation(index, y),
        );
        spins[index] = {
          x: rate(sa.x, sb.x, 0),
          y: rate(sa.y, sb.y, 0),
          z: rate(sa.z, sb.z, 0),
        };
      }

      const ta: IAutoMovieVector3 = a.root?.translation ?? ORIGIN;
      const tb: IAutoMovieVector3 = b.root?.translation ?? ORIGIN;
      const ti: IAutoMovieVector3 = instant.root?.translation ?? ORIGIN;

      // Rotation vectors are taken from the far sample when reading both sides,
      // where the near one's is the whole turn, and from the instant otherwise.
      const origin: IAutoMovieQuaternion =
        (both ? b : instant).root?.rotation ??
        AutoMovieEngineQuaternion.identity();
      const spin: (rotation: IAutoMovieQuaternion) => IAutoMovieVector3 =
        prepareSpin(AutoMovieEngineQuaternion.inverse(origin));
      const ra: IAutoMovieVector3 = spin(
        a.root?.rotation ?? AutoMovieEngineQuaternion.identity(),
      );
      const rb: IAutoMovieVector3 = spin(
        both
          ? origin
          : (b.root?.rotation ?? AutoMovieEngineQuaternion.identity()),
      );
      return {
        pose,
        velocity: {
          joints,
          spins,
          linear: {
            x: rate(ta.x, tb.x, ti.x),
            y: rate(ta.y, tb.y, ti.y),
            z: rate(ta.z, tb.z, ti.z),
          },
          angular: {
            x: rate(ra.x, rb.x, 0),
            y: rate(ra.y, rb.y, 0),
            z: rate(ra.z, rb.z, 0),
          },
        },
      };
    };
  }

  /**
   * The swivel tolerance, degrees, a continued fit is refined to for the
   * `continued` samples of a velocity read at `step` that an inertialization of
   * `duration` decays.
   *
   * A continued fit lies within its tolerance `τ` of its bracket's best
   * (`IAutoMovieSwivelNear`), and a swivel turns its chain's root about one
   * axis, so the joint's turn is off by at most `τ`. The three-point difference
   * weighs its samples `(3, 4, 1) / 2h`, so one read's rate is off by at most
   * `4 τ / h`, and the offset an inertialization decays is the difference of
   * two reads, the source's and the target's, off by at most `8 τ / h`. An
   * offset velocity error `δv` moves the decayed offset by at most `256 / 3125
   * δv duration`, the peak of its quintic's signed lobe (`inertializeOffset`,
   * linear in the velocity over a fixed duration). That is held to
   * `AutoMovieEngineRomTolerance`, the resolution a solver need resolve a joint's angle to,
   * so `τ = AutoMovieEngineRomTolerance h 3125 / (8 256 duration)`: 3.8e-5 degrees for a 1 ms
   * step and a 0.4 s decay, where a fit's own resolution
   * (`hingedArmSwivel.RESOLUTION`, 0.0062 degrees) bounds the displacement at
   * 1.6 degrees.
   * @param step The difference interval `h`, seconds; positive.
   * @param duration The decay the read feeds, seconds; positive.
   * @returns Degrees.
   */
  export function samplePoseVelocityTolerance(
    step: number,
    duration: number,
  ): number {
    if (step <= 0 || duration <= 0)
      throw new Error(
        "A continued fit's tolerance needs a positive step and decay",
      );
    return (AutoMovieEngineRomTolerance * step * 3125) / (8 * 256 * duration);
  }

  /**
   * The rotation vector (axis times angle in radians) of a unit quaternion,
   * taking the shorter of the two equivalent rotations.
   * @param q A unit quaternion.
   * @returns Its rotation vector.
   */
  export function samplePoseVelocityRotationVector(
    q: IAutoMovieQuaternion,
  ): IAutoMovieVector3 {
    const sign: number = q.w < 0 ? -1 : 1;
    const w: number = Math.min(1, sign * q.w);
    const sine: number = Math.hypot(q.x, q.y, q.z);
    if (sine < 1e-12)
      return { x: 2 * sign * q.x, y: 2 * sign * q.y, z: 2 * sign * q.z };
    const angle: number = 2 * Math.atan2(sine, w);
    const k: number = (sign * angle) / sine;
    return { x: q.x * k, y: q.y * k, z: q.z * k };
  }

  /**
   * Prepare caller-admitted clinical motion by seconds, using clamped or looping
   * clip time and the outgoing segment's easing. Ordered keyframes and valid
   * pose/easing data are validateMotion's premise. End samples shallowly share
   * frame data; interior samples interpolate joints, roots and expressions,
   * treating unauthored values as neutral.
   */
  export function prepareSampleMotion(
    motion: IAutoMovieMotion,
  ): (t: number) => IAutoMovieMotionSample {
    return prepareReadMotion(
      motion,
      prepareMotionSample(motion),
      prepareInterpolateKeys(motion),
    );
  }

  /**
   * Prepare the clinical pose of admitted motion by clip-local seconds. This
   * uses the full sample's skeleton, joint order, easing and neutral values.
   * Endpoint pose wrappers borrow their key's joints and root.
   */
  export function prepareSamplePose(
    motion: IAutoMovieMotion,
  ): (t: number) => IAutoMoviePose {
    return prepareReadMotion(
      motion,
      preparePoseAtKey(motion),
      preparePoseBetween(motion),
    );
  }

  /** Prepare the same angle a sampled pose exposes for one joint axis. */
  export function prepareSampleJointAngle(
    motion: IAutoMovieMotion,
    bone: AutoMovieHumanoidBone,
    axis: "flexion" | "abduction" | "twist",
  ): (t: number) => number {
    const angles = motion.keyframes.map((key) => {
      // The original pose exposes the first duplicate at endpoints and the last
      // duplicate when interpolating a segment.
      let first: IAutoMovieJointPose | undefined;
      let last: IAutoMovieJointPose | undefined;
      for (const joint of key.pose.joints) {
        if (joint.bone !== bone) continue;
        if (first === undefined) first = joint;
        last = joint;
      }
      return {
        endpoint: first?.[axis] ?? 0,
        interior: last?.[axis] ?? null,
      };
    });
    return prepareReadMotion(
      motion,
      (_key, index) => angles[index]!.endpoint,
      (_lo, _hi, index) => {
        const angle = prepareLerpAxis(
          angles[index]!.interior,
          angles[index + 1]!.interior,
        );
        return (u): number => angle(u) ?? 0;
      },
    );
  }

  /**
   * Prepare the root of an admitted motion by clip-local seconds, borrowing
   * endpoint transforms.
   */
  export function prepareSampleRoot(
    motion: IAutoMovieMotion,
  ): (t: number) => IAutoMovieTransform | null {
    return prepareReadMotion(motion, rootAtKey, prepareRootBetween);
  }

  /**
   * Prepare a CSS-style cubic Bézier easing `[x1, y1, x2, y2]`.
   *
   * A read solves the parametric x(s) = ratio for the curve parameter `s`
   * (Newton with a bisection fallback), then returns y(s). Endpoints are fixed
   * at (0,0)–(1,1). The caller supplies CSS-legal x controls in [0,1], as
   * validateMotion requires; finite y controls may overshoot the output
   * interval. The ratio is clamped to [0,1].
   */
  export function prepareCubicBezierEasing(
    control: readonly [number, number, number, number],
  ): (ratio: number) => number {
    const x: IBezier = prepareBezier(control[0], control[2]);
    const y: IBezier = prepareBezier(control[1], control[3]);
    return (ratio: number): number => {
      const goal: number = Math.min(1, Math.max(0, ratio));
      let s: number = goal;
      for (let i: number = 0; i < 8; ++i) {
        const dx: number = x.value(s) - goal;
        if (Math.abs(dx) < 1e-5) break;
        const slope: number = x.slope(s);
        if (Math.abs(slope) < 1e-6) break;
        s -= dx / slope;
      }
      s = Math.min(1, Math.max(0, s));
      // Newton stalls where x'(s) ≈ 0 (a legal steep curve like [1,0,0,1]);
      // when the residual shows it did not converge, bisect on [0,1]: x(0)=0
      // and x(1)=1, so a root exists, and CSS-legal control x's keep x(s)
      // monotone.
      if (Math.abs(x.value(s) - goal) >= 1e-5) {
        // The bracket is closed to the width 32 bisections leave
        // (`bracketedCrossing`: false position on the cubic, then bisection for
        // whatever width that leaves), and its middle taken as before.
        const closed: ICubicBezierEasingClosed =
          AutoMovieEngineMath.bracketedCrossing({
            f: (u: number): number => x.value(u) - goal,
            past: (excess: number): boolean => excess >= 0,
            low: 0,
            high: 1,
            tolerance: 2 ** -BEZIER_HALVINGS,
          });
        s = (closed.low + closed.high) / 2;
      }
      return y.value(s);
    };
  }

  /** The minimum-jerk profile's readers, by normalized time. */
  export interface IMinimumJerk {
    /** The share `s`, its rate `ds` and its acceleration `dds`. */
    profile: (u: number) => IAutoMovieMinimumJerk.IProfile;

    /**
     * The same normalized displacement fraction s, without derivative work or a
     * profile record. A time outside [0,1] holds the corresponding endpoint.
     */
    share: (u: number) => number;

    /**
     * The first derivative ds with respect to normalized time, without the
     * displacement, second derivative or profile record. Times outside [0,1]
     * return literal zero.
     */
    rate: (u: number) => number;
  }

  /**
   * Prepare the minimum-jerk normalized profile and its first two derivatives:
   * the share of a point-to-point movement completed at normalized time `u`.
   *
   * Flash and Hogan (1985, J. Neurosci. 5:1688) showed that unconstrained
   * point-to-point arm movements follow the trajectory minimizing integrated
   * squared jerk, which for rest-to-rest motion is the quintic `s(u) = 10 u^3 -
   * 15 u^4 + 6 u^5`: zero velocity and acceleration at both ends and a
   * bell-shaped speed profile peaking at `u = 0.5` with 1.875 times the mean
   * speed. Outside `[0, 1]` the profile holds its end value with zero
   * derivatives, so a sum of units can be evaluated at any time.
   *
   * Derivatives are with respect to `u`; divide the first by the duration and
   * the second by its square for seconds. share reads only the displacement
   * fraction and rate only the first derivative, with identical admission,
   * endpoint clipping and the selected polynomial arithmetic, without the
   * unused fields or a profile record. The position uses `s(u) = 1 - s(1 - u)`
   * above one half to keep the share in [0, 1] even at representable times
   * immediately before the endpoint.
   *
   * @returns The readers of a normalized time; outside [0, 1] the profile holds
   *   an end.
   */
  export function prepareMinimumJerk(): IMinimumJerk {
    function share(u: number): number {
      if (u <= 0) return 0;
      if (u >= 1) return 1;
      const reflected: boolean = u > 0.5;
      const w: number = reflected ? 1 - u : u;
      const w2: number = w * w;
      const firstHalf: number = w2 * w * (10 - 15 * w + 6 * w2);
      return reflected ? 1 - firstHalf : firstHalf;
    }
    function rate(u: number): number {
      if (u <= 0 || u >= 1) return 0;
      const u2: number = u * u;
      return 30 * u2 * (1 - 2 * u + u2);
    }
    return {
      profile: (u: number): IAutoMovieMinimumJerk.IProfile => {
        if (u <= 0) return { s: 0, ds: 0, dds: 0 };
        if (u >= 1) return { s: 1, ds: 0, dds: 0 };
        return {
          s: share(u),
          ds: rate(u),
          dds: 60 * u * (1 - 3 * u + 2 * (u * u)),
        };
      },
      share,
      rate,
    };
  }

  /**
   * Prepare the minimum-jerk share's quadratic factor `10 - 15 u + 6 u^2`, so
   * that `s(u) = u^3 (10 - 15 u + 6 u^2)`.
   *
   * A caller that keeps the cube separate, as scale-aware or logarithmic
   * arithmetic does for tiny phases, reads the same polynomial as the share
   * without underflowing it. The factor falls from 10 at zero to 1 at one.
   *
   * @returns The reader of a normalized time, inside [0, 1] for a point on the
   *   profile: the factor, between 1 and 10 on [0, 1].
   */
  export function prepareMinimumJerkRemainder(): (u: number) => number {
    return (u: number): number => 10 - 15 * u + 6 * u * u;
  }

  /**
   * Prepare the normalized time at which the profile has covered a share of its
   * travel, the inverse of `share`: 0 for a share of none or less, 1 for the
   * whole travel or more, and otherwise the time `share` reaches it at, by
   * bisection to 2^-48 of the unit, since the quintic is strictly increasing on
   * [0, 1] and has no closed-form inverse.
   */
  export function prepareMinimumJerkTime(): (travel: number) => number {
    const { share, rate }: IMinimumJerk = prepareMinimumJerk();
    return (travel: number): number => {
      if (travel <= 0) return 0;
      if (travel >= 1) return 1;
      let low: number = 0;
      let high: number = 1;
      let u: number = travel;
      for (let i: number = 0; i < 64; ++i) {
        const miss: number = share(u) - travel;
        if (miss === 0) return u;
        if (miss < 0) low = u;
        else high = u;
        const slope: number = rate(u);
        let next: number = slope > 0 ? u - miss / slope : NaN;
        if (!(next > low && next < high)) next = (low + high) / 2;
        if (Math.abs(next - u) <= 2 ** -48 || high - low <= 2 ** -48)
          return next;
        u = next;
      }
      return u;
    };
  }

  /**
   * Prepare a normalized easing curve: maps a linear ratio in `[0, 1]` between
   * two keyframes to an eased ratio in `[0, 1]`.
   *
   * Covers the named {@link AutoMovieEasing} curves. `cubicBezier` is handled
   * separately by {@link prepareCubicBezierEasing} since it needs the
   * keyframe's control points; passing `"cubicBezier"` here falls back to
   * linear.
   */
  export function prepareEase(
    curve: AutoMovieEasing,
  ): (ratio: number) => number {
    switch (curve) {
      case "linear":
      case "cubicBezier":
        // The control points are evaluated by prepareCubicBezierEasing.
        return clampRatio;
      case "easeIn":
        return (ratio: number): number => {
          const x: number = clampRatio(ratio);
          return x * x;
        };
      case "easeOut":
        return (ratio: number): number => {
          const x: number = clampRatio(ratio);
          return 1 - (1 - x) * (1 - x);
        };
      case "easeInOut":
        return (ratio: number): number => {
          const x: number = clampRatio(ratio);
          return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
        };
      case "step":
        return (ratio: number): number => (clampRatio(ratio) < 1 ? 0 : 1);
    }
    throw new Error(`unknown easing curve "${String(curve)}"`);
  }

  /**
   * Prepare the decaying offset of one channel after a transition, by
   * inertialization.
   *
   * Bollo (Inertialization: High-Performance Animation Transitions in Gears of
   * War, GDC 2018) replaces a cross-fade with an offset: at the cut the new
   * motion starts at once, and the difference between the old and the new value
   * (`x0`) and velocity (`v0`) decays to zero over `t1` seconds on a quintic
   * with zero value, velocity and acceleration at `t1`. Written about `s = t1 -
   * t`, that quintic is `x(t) = s^4 (b + c s)` with `b = (5 x0 + v0 t1) / t1^4`
   * and `c = -(4 x0 + v0 t1) / t1^5`: it starts at `x0` with slope `v0`, so the
   * displayed value and velocity are continuous at the cut, and it keeps the
   * sign of `x0` exactly when `b` does, that is when `t1 <= -5 x0 / v0` for a
   * velocity heading toward zero. Bollo's clamp shortens `t1` to that bound, so
   * the offset never overshoots; a velocity heading away needs no clamp. A zero
   * offset leaves the signed lobe `v0 s^4 t / t1^4`, which returns to zero
   * without crossing it.
   *
   * Unlike a critically damped spring, which only approaches zero, the quintic
   * ends at exactly zero at `t1`, so a transition has a finite, known end; it
   * is closed-form in the elapsed time, so any frame can be evaluated alone.
   *
   * The clamp buys its guarantee with acceleration: the quintic starts at `-(8
   * v0 t1 + 20 x0) / t1^2`, which at the clamped time is `4 v0^2 / (5 x0)`,
   * without bound as a channel is cut nearer the instant it passes its target.
   * A channel cut there stops within milliseconds, a step in velocity in all
   * but name. With `through` the clamp is not taken: the same quintic runs the
   * whole `duration`, so its starting acceleration stays within `(8 |v0|
   * duration + 20 |x0|) / duration^2`, and the offset passes through zero and
   * returns, by no more than the velocity in excess of `5 |x0| / duration`
   * times `256 duration / 3125`, the peak of the signed lobe. That is the
   * follow-through of a body that reaches a pose at speed.
   *
   * @param x0 Offset at the cut, any unit.
   * @param v0 Offset velocity at the cut, that unit per second.
   * @param duration Requested decay time `t1`, seconds; positive.
   * @param through Whether an offset heading to zero faster than the decay
   *   absorbs passes through it, bounded as above, instead of stopping short.
   * @returns The reader of the seconds since the cut: the offset, its velocity
   *   and the decay time used.
   */
  export function prepareInertializeOffset(
    x0: number,
    v0: number,
    duration: number,
    through?: boolean,
  ): (t: number) => IAutoMovieInertializeOffset.IState {
    const { end: t1, b, c }: IInertialDecay = prepareInertialDecay(
      x0,
      v0,
      duration,
      through,
    );
    if (t1 <= 0)
      return (): IAutoMovieInertializeOffset.IState => ({
        value: 0,
        velocity: 0,
        duration: 0,
      });
    return (t: number): IAutoMovieInertializeOffset.IState => {
      if (t >= t1) return { value: 0, velocity: 0, duration: t1 };
      const s: number = t1 - Math.max(0, t);
      const s3: number = s * s * s;
      const factor: number = b + c * s;
      return {
        value: s3 * s * factor,
        velocity: -(4 * s3 * factor + s3 * s * c),
        duration: t1,
      };
    };
  }

  /**
   * Prepare a rigid frame to carry its motion into a new path at a cut.
   *
   * Capture the source's offset from the target and one-sided velocity
   * differences, then decay them by {@link prepareInertializeOffset}. This is
   * the rigid counterpart of {@link prepareInertializePose} when no clinical
   * angles need
   * decoding. Evaluate the returned function at the elapsed second with the
   * target frame at that second. It reads no other times and copies the
   * target's scale.
   *
   * @param source The displayed frame one step before and exactly at the cut.
   * @param target The incoming frame at the cut and one step after it.
   * @param step Common difference step in seconds, positive.
   * @param duration Requested decay in seconds, positive.
   * @param through Whether to keep bounded follow-through for the full
   *   duration.
   * @returns A sampler of the offset applied to a live target frame.
   * @throws {RangeError} If the difference step or duration is not positive.
   */
  export function prepareInertialTransform(
    source: readonly [before: IAutoMovieTransform, cut: IAutoMovieTransform],
    target: readonly [cut: IAutoMovieTransform, after: IAutoMovieTransform],
    step: number,
    duration: number,
    through: boolean = false,
  ): (t: number, frame: IAutoMovieTransform) => IAutoMovieTransform {
    const [earlier, from] = source;
    const [to, later] = target;
    const x: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      from.translation,
      to.translation,
    );
    const v: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.subtract(from.translation, earlier.translation),
        AutoMovieEngineVector3.subtract(later.translation, to.translation),
      ),
      1 / step,
    );
    const rotation: (
      t: number,
      rotation: IAutoMovieQuaternion,
    ) => IAutoMovieQuaternion =
      AutoMovieEngineMotionSampling.prepareInertialRotation(
        [earlier.rotation, from.rotation],
        [to.rotation, later.rotation],
        step,
        duration,
        through,
      );
    const decay: (t: number) => IAutoMovieVector3 = prepareDecay(
      x,
      v,
      duration,
      through,
    );
    return (t: number, frame: IAutoMovieTransform): IAutoMovieTransform => ({
      translation: AutoMovieEngineVector3.add(frame.translation, decay(t)),
      rotation: rotation(t, frame.rotation),
      scale: { ...frame.scale },
    });
  }

  /**
   * Prepare the angular carry into a new rotation without moving its origin.
   *
   * Read both motions in the same world or parent-local frame. The shorter
   * rotation-vector offset and one-sided rate difference decay on
   * {@link prepareInertializeOffset}. The normalized result applies the offset before
   * the supplied live target rotation. Use {@link prepareInertialTransform} when
   * translation also carries.
   *
   * @param source Rotations one step before and exactly at the cut.
   * @param target Rotations at the cut and one step after it.
   * @param step Common difference step in seconds, positive.
   * @param duration Requested decay in seconds, positive.
   * @param through Whether to keep bounded follow-through for the full
   *   duration.
   * @returns A sampler of the offset applied to a live target rotation.
   * @throws {RangeError} If the difference step or duration is not positive.
   */
  export function prepareInertialRotation(
    source: readonly [before: IAutoMovieQuaternion, cut: IAutoMovieQuaternion],
    target: readonly [cut: IAutoMovieQuaternion, after: IAutoMovieQuaternion],
    step: number,
    duration: number,
    through: boolean = false,
  ): (t: number, rotation: IAutoMovieQuaternion) => IAutoMovieQuaternion {
    if (step <= 0)
      throw new RangeError("Inertialization needs a positive step");
    if (duration <= 0)
      throw new RangeError("Inertialization needs a positive duration");
    const [earlier, from] = source;
    const [to, later] = target;
    const x: IAutoMovieVector3 = relativeRotationVector(to, from);
    const v: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.subtract(
        relativeRotationVector(earlier, from),
        relativeRotationVector(to, later),
      ),
      1 / step,
    );
    const decay: (t: number) => IAutoMovieVector3 = prepareDecay(
      x,
      v,
      duration,
      through,
    );
    return (
      t: number,
      rotation: IAutoMovieQuaternion,
    ): IAutoMovieQuaternion => {
      const turn: IAutoMovieVector3 = decay(t);
      const angle: number = AutoMovieEngineVector3.length(turn);
      const offset: IAutoMovieQuaternion =
        angle < 1e-12
          ? AutoMovieEngineQuaternion.identity()
          : readRotationVectorExponential(turn, angle);
      return AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(offset, rotation),
      );
    };
  }

  /**
   * Prepare the inertialized transition between two poses: the target motion
   * plays from the cut, and the source's offset from it decays to zero.
   *
   * At the cut the displayed pose was the source; from then on it is the target
   * plus an offset. Every rotation's offset `q_s q_t^-1` (each joint's
   * articulation and the root's rotation) decays as its rotation vector, per
   * axis, with the angular velocity offset, by {@link prepareInertializeOffset}
   * (Bollo, GDC 2018), and is applied before the target rotation; the root
   * translation decays per axis the same way. Each is therefore continuous in
   * value and
   * velocity at the cut, reaches the target exactly at its own clamped decay
   * time and never overshoots it.
   *
   * A ball joint is blended as a rotation, never per clinical angle: its
   * `[flexion, abduction, twist]` is an Euler chart, and at the chart's gimbal
   * nearly equal rotations have far apart triples, whose per-angle blend swings
   * the bone through poses neither side holds. The blended rotation is lowered
   * to angles through the rig
   * ({@link AutoMovieEngineKinematics.preparePoseJointCodec}), in the chart its range
   * of motion admits best. A joint with no offset left returns the target's own
   * angles untouched.
   *
   * A hinge or a two-axis joint (`IAutoMoviePoseJointCodec.ICodec.ball` false)
   * is blended per angle instead, each angle's offset decayed with its rate
   * offset: the rotations its angles span are a lower-dimensional set, and an
   * offset rotation applied to one of them leaves that set, which the lowering
   * would answer with motion on an axis the joint does not have. Its angles
   * have no gimbal inside their range, so the per-angle blend is the faithful
   * one.
   *
   * The result is a pure function of the elapsed time and the target pose at
   * that time, so a caller can evaluate it on any grid. Contact corrections
   * (foot planting, grips) belong after it: an inertialized planted foot would
   * slide in world space (Holden, Dead Blending, 2023).
   *
   * @param source The displayed pose and its velocity at the cut.
   * @param target The target's pose and velocity at the cut.
   * @param duration Requested decay time, seconds; positive.
   * @param through Whether an offset heading to its target faster than the
   *   decay absorbs passes through it and returns, as
   *   `prepareInertializeOffset` bounds, instead of stopping short of it within
   *   milliseconds: the "never overshoots" above is then given up for a bounded
   *   acceleration at the cut.
   * @param codec The codec of the rig the joints' angles are read through, the
   *   one both states' `spins` were sampled with.
   * @returns The reader of the seconds since the cut and the target pose at
   *   them: the displayed pose.
   */
  export function prepareInertializePose(
    source: IAutoMoviePoseState,
    target: IAutoMoviePoseState,
    duration: number,
    through: boolean,
    codec: IAutoMoviePoseJointCodec.ICodec,
  ): (t: number, pose: IAutoMoviePose) => IAutoMoviePose {
    const left: IPosed = posed(source.pose);
    const entered: IPosed = posed(target.pose);
    const offsets: (
      | ((t: number) => IAutoMovieQuaternion | null)
      | undefined
    )[] = [];
    // Angle offsets and their rates, for the joints that are not ball joints.
    const hinged: (((t: number) => Angles) | undefined)[] = [];
    const turned: AutoMovieHumanoidBone[] = [];
    const bent: AutoMovieHumanoidBone[] = [];
    for (const joint of [...source.pose.joints, ...target.pose.joints]) {
      const index: number = AutoMovieEngineBoneIndex[joint.bone];
      if (offsets[index] !== undefined || hinged[index] !== undefined) continue;
      const s: Angles = left.angles[index] ?? NEUTRAL;
      const e: Angles = entered.angles[index] ?? NEUTRAL;
      if (!codec.ball(index)) {
        const rs: Angles = source.velocity.joints[index] ?? NEUTRAL;
        const re: Angles = target.velocity.joints[index] ?? NEUTRAL;
        const x: Angles = [s[0] - e[0], s[1] - e[1], s[2] - e[2]];
        const v: Angles = [rs[0] - re[0], rs[1] - re[1], rs[2] - re[2]];
        if (
          x[0] !== 0 ||
          x[1] !== 0 ||
          x[2] !== 0 ||
          v[0] !== 0 ||
          v[1] !== 0 ||
          v[2] !== 0
        ) {
          hinged[index] = prepareHinged(x, v, duration, through);
          bent.push(joint.bone);
        }
        continue;
      }
      const vs: IAutoMovieVector3 = source.velocity.spins[index] ?? ORIGIN;
      const ve: IAutoMovieVector3 = target.velocity.spins[index] ?? ORIGIN;
      const same: boolean = s[0] === e[0] && s[1] === e[1] && s[2] === e[2];
      const x: IAutoMovieVector3 = same
        ? ORIGIN
        : AutoMovieEngineMotionSampling.samplePoseVelocityRotationVector(
            AutoMovieEngineQuaternion.multiply(
              codec.rotation(index, s),
              AutoMovieEngineQuaternion.inverse(codec.rotation(index, e)),
            ),
          );
      const v: IAutoMovieVector3 = {
        x: vs.x - ve.x,
        y: vs.y - ve.y,
        z: vs.z - ve.z,
      };
      if (same && v.x === 0 && v.y === 0 && v.z === 0) continue;
      offsets[index] = prepareDecayedOffset(x, v, duration, through);
      turned.push(joint.bone);
    }
    const eased: AutoMovieHumanoidBone[] = [...turned, ...bent];
    const rootTranslation: (t: number) => IAutoMovieVector3 = prepareDecay(
      AutoMovieEngineVector3.subtract(
        source.pose.root?.translation ?? ORIGIN,
        target.pose.root?.translation ?? ORIGIN,
      ),
      AutoMovieEngineVector3.subtract(
        source.velocity.linear,
        target.velocity.linear,
      ),
      duration,
      through,
    );
    const rootOffset: (t: number) => IAutoMovieQuaternion | null =
      prepareDecayedOffset(
        AutoMovieEngineMotionSampling.samplePoseVelocityRotationVector(
          AutoMovieEngineQuaternion.multiply(
            source.pose.root?.rotation ?? AutoMovieEngineQuaternion.identity(),
            AutoMovieEngineQuaternion.inverse(
              target.pose.root?.rotation ??
                AutoMovieEngineQuaternion.identity(),
            ),
          ),
        ),
        {
          x: source.velocity.angular.x - target.velocity.angular.x,
          y: source.velocity.angular.y - target.velocity.angular.y,
          z: source.velocity.angular.z - target.velocity.angular.z,
        },
        duration,
        through,
      );
    // One joint shown: its target angles and what is left of its offset.
    const shown: ((base: Angles, t: number) => Angles)[] =
      AutoMovieEngineBoneNames.map(
        (
          _: AutoMovieHumanoidBone,
          index: number,
        ): ((base: Angles, t: number) => Angles) => {
          const h: ((t: number) => Angles) | undefined = hinged[index];
          if (h !== undefined)
            return (base: Angles, t: number): Angles => {
              const angles: Angles = h(t);
              return [
                base[0] + angles[0],
                base[1] + angles[1],
                base[2] + angles[2],
              ];
            };
          const o: ((t: number) => IAutoMovieQuaternion | null) | undefined =
            offsets[index];
          if (o === undefined) return (base: Angles): Angles => base;
          return (base: Angles, t: number): Angles => {
            const offset: IAutoMovieQuaternion | null = o(t);
            return offset === null
              ? base
              : codec.angles(
                  index,
                  AutoMovieEngineQuaternion.normalize(
                    AutoMovieEngineQuaternion.multiply(
                      offset,
                      codec.rotation(index, base),
                    ),
                  ),
                );
          };
        },
      );
    return (t: number, pose: IAutoMoviePose): IAutoMoviePose => {
      const { order, angles }: IPosed = posed(pose);
      const joints: IAutoMovieJointPose[] = [
        ...order.map(
          (index: number): AutoMovieHumanoidBone =>
            AutoMovieEngineBoneNames[index]!,
        ),
        ...eased.filter(
          (bone: AutoMovieHumanoidBone): boolean =>
            angles[AutoMovieEngineBoneIndex[bone]] === undefined,
        ),
      ].map((bone: AutoMovieHumanoidBone): IAutoMovieJointPose => {
        const index: number = AutoMovieEngineBoneIndex[bone];
        const joint: Angles = shown[index]!(angles[index] ?? NEUTRAL, t);
        return {
          bone,
          flexion: joint[0],
          abduction: joint[1],
          twist: joint[2],
        };
      });
      return {
        skeleton: pose.skeleton,
        root: {
          translation: AutoMovieEngineVector3.add(
            pose.root?.translation ?? ORIGIN,
            rootTranslation(t),
          ),
          rotation: AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(
              rootOffset(t) ?? AutoMovieEngineQuaternion.identity(),
              pose.root?.rotation ?? AutoMovieEngineQuaternion.identity(),
            ),
          ),
          scale: pose.root?.scale ?? { x: 1, y: 1, z: 1 },
        },
        joints,
      };
    };
  }

  /**
   * Prepare the smaller of two values with the corner where they cross rounded
   * off, so a quantity that follows whichever of two curves is lower changes
   * over from one to the other with a continuous rate.
   *
   * It is the quadratic polynomial smooth minimum: with `h = max(width - |a -
   * b|, 0) / width`, the result is `min(a, b) - h² width / 4`. It equals the
   * plain minimum wherever the two values differ by `width` or more, never
   * exceeds it, and falls below it by at most a quarter of the width, where the
   * two are equal. Its first derivative in either argument is continuous. The
   * larger of two values is the same rule negated: `-smoothMinimum(-a, -b,
   * width)`, which never falls below the plain maximum.
   *
   * @param width The difference under which the two blend, in their unit;
   *   positive.
   * @returns The reader of the two values: the rounded minimum.
   * @throws If the width is not positive.
   */
  export function prepareSmoothMinimum(
    width: number,
  ): (a: number, b: number) => number {
    if (width <= 0) throw new Error("A smooth minimum needs a positive width");
    return (a: number, b: number): number => {
      const h: number = Math.max(width - Math.abs(a - b), 0) / width;
      return Math.min(a, b) - (h * h * width) / 4;
    };
  }

  /**
   * Prepare the seconds of a finite ordered window at a finite positive Hz rate,
   * retaining both endpoints and coalescing instants that round together. A
   * zero-width window returns one instant; the caller owns the new array.
   */
  export function prepareWindowSampleTimes(
    start: number,
    end: number,
    sampleRate: number,
  ): number[] {
    if (start === end) return [start];
    // An ordered window and a positive rate define the grid's domain.
    if (start > end || sampleRate <= 0)
      throw new RangeError("The sample window must fit an ordered seconds grid.");
    // Opposite finite ends can overflow their own difference; halving both
    // keeps the frame count representable.
    const span: number = end - start;
    const frames: number = Math.ceil(
      span < Infinity
        ? span * sampleRate
        : (end * 0.5 - start * 0.5) * sampleRate * 2,
    );
    // The 32-bit array length needs room for the start as well as every frame.
    if (frames >= 2 ** 32 - 1)
      throw new RangeError("The sample window must fit an ordered seconds grid.");

    const times: number[] = [start];
    let prior: number = start;
    for (let index: number = 1; index < frames; ++index) {
      const offset: number = index / sampleRate;
      const t: number =
        offset < Infinity
          ? start + offset
          : (start * 0.5 + (index * 0.5) / sampleRate) * 2;
      if (t >= end) break;
      if (t > prior) {
        times.push(t);
        prior = t;
      }
    }
    times.push(end);
    return times;
  }

  /**
   * Prepare the blend of a nonempty list of admitted same-skeleton clinical
   * poses by positive weights per non-null axis. Bone order follows first
   * appearance; root is the last owning layer's value, else the last non-null
   * root. The result does not clamp ROM.
   */
  export function prepareBlendPoses(): (
    layers: IAutoMoviePoseLayer[],
  ) => IAutoMoviePose {
    return (layers: IAutoMoviePoseLayer[]): IAutoMoviePose => {
      if (layers.length === 0) throw new Error("blend poses must not be empty");

      const blended: (IAxisAccumulator | undefined)[] = [];
      const order: IAxisAccumulator[] = [];
      for (const layer of layers)
        for (const joint of layer.pose.joints) {
          const index: number = AutoMovieEngineBoneIndex[joint.bone];
          let entry: IAxisAccumulator | undefined = blended[index];
          if (entry === undefined) {
            entry = {
              bone: joint.bone,
              flexion: { weight: 0, weighted: 0 },
              abduction: { weight: 0, weighted: 0 },
              twist: { weight: 0, weighted: 0 },
            };
            blended[index] = entry;
            order.push(entry);
          }
          accumulate(entry.flexion, layer.weight, joint.flexion);
          accumulate(entry.abduction, layer.weight, joint.abduction);
          accumulate(entry.twist, layer.weight, joint.twist);
        }

      let root: IAutoMovieTransform | null = layers[0]!.pose.root;
      const owning: IAutoMoviePoseLayer[] = layers.filter(
        (layer: IAutoMoviePoseLayer): boolean => layer.ownsRoot === true,
      );
      if (owning.length > 0) root = owning[owning.length - 1]!.pose.root;
      else
        for (const layer of layers)
          if (layer.pose.root !== null) root = layer.pose.root;

      return {
        skeleton: layers[0]!.pose.skeleton,
        root,
        joints: order.map(
          (entry: IAxisAccumulator): IAutoMovieJointPose => ({
            bone: entry.bone,
            flexion: accumulated(entry.flexion),
            abduction: accumulated(entry.abduction),
            twist: accumulated(entry.twist),
          }),
        ),
      };
    };
  }

  /**
   * Prepare the union of a nonempty list of admitted same-skeleton poses by bone
   * with later joints winning. Bone order follows first appearance, root is the
   * last non-null value, and the first pose supplies skeleton identity. Returned
   * joint/root objects are borrowed.
   */
  export function prepareMergePoses(): (
    poses: IAutoMoviePose[],
  ) => IAutoMoviePose {
    return (poses: IAutoMoviePose[]): IAutoMoviePose => {
      if (poses.length === 0) throw new Error("merge poses must not be empty");

      const joints: IAutoMovieJointPose[] = [];
      let root: IAutoMovieTransform | null = poses[0]!.root;
      for (const pose of poses) {
        if (pose.root !== null) root = pose.root;
        for (const joint of pose.joints) {
          const place: number = joints.findIndex(
            (earlier: IAutoMovieJointPose): boolean =>
              earlier.bone === joint.bone,
          );
          if (place < 0) joints.push(joint);
          else joints[place] = joint;
        }
      }
      return {
        skeleton: poses[0]!.skeleton,
        root,
        joints,
      };
    };
  }

  /** A pose cut into a motion whose rate is unknown. */
  export interface IDeadBlend {
    /** The displayed pose and its velocity at the cut. */
    source: IAutoMoviePoseState;

    /** Seconds the incoming motion takes to fade in, positive. */
    duration: number;

    /** Seconds the outgoing velocity takes to halve, positive. */
    halflife: number;

    /** The rig the joints are read through; rest-relative when absent. */
    rig?: IAutoMoviePoseRig;
  }

  /** A frame cut into a motion whose rate is unknown. */
  export interface IDeadTransform {
    /** The displayed frame and its rates at the cut. */
    source: IAutoMovieMotionFrameSample;

    /** Seconds the incoming motion takes to fade in, positive. */
    duration: number;

    /** Seconds the outgoing velocity takes to halve, positive. */
    halflife: number;
  }

  /**
   * Smooths a cut into a motion whose rate at the cut is unknown.
   *
   * The outgoing pose runs on at a decaying rate while the incoming one fades
   * in, so pose and rate are continuous at the cut. Use it for an interruption.
   * Where the incoming rate is known use `prepareInertializePose`. Apply plants and
   * grips after it. No refusal.
   *
   * Skill and seed change nothing here.
   *
   * Follows Holden 2023, "Dead Blending".
   *
   * @param props The outgoing state, the fade and the halflife.
   * @returns The pose for the seconds since the cut and the incoming pose then.
   */
  export function prepareDeadBlend(
    props: IDeadBlend,
  ): (t: number, pose: IAutoMoviePose) => IAutoMoviePose {
    const { source, duration } = props;
    const cut: IPosed = posed(source.pose);
    const codec = AutoMovieEngineKinematics.preparePoseJointCodec(props.rig);
    const extrapolate = prepareDeadSeconds(props.halflife);
    const root = source.pose.root ?? IDENTITY_TRANSFORM;
    const rootRotation = prepareDeadRotation(
      root.rotation,
      source.velocity.angular,
    );
    const active: number[] = [];
    const readers = AutoMovieEngineBoneNames.map((_, index: number) => {
      const from: Angles = cut.angles[index] ?? NEUTRAL;
      const rate: Angles = source.velocity.joints[index] ?? NEUTRAL;
      const spin = source.velocity.spins[index] ?? ORIGIN;
      if (
        cut.angles[index] !== undefined ||
        rate.some((r) => r !== 0) ||
        spin.x !== 0 ||
        spin.y !== 0 ||
        spin.z !== 0
      )
        active.push(index);
      if (codec.ball(index)) {
        const rotate = prepareDeadRotation(codec.rotation(index, from), spin);
        return (to: Angles, seconds: number, fade: number): Angles =>
          codec.angles(index, rotate(seconds, codec.rotation(index, to), fade));
      }
      return (to: Angles, seconds: number, fade: number): Angles => {
        const result: Angles = [0, 0, 0];
        for (let i = 0; i < 3; ++i) {
          const outgoing = from[i]! + rate[i]! * seconds;
          result[i] =
            outgoing +
            fade * AutoMovieEngineMath.shortestDegrees(to[i]! - outgoing);
        }
        return result;
      };
    });
    return (t, pose) => {
      if (t <= 0) return source.pose;
      if (t >= duration) return pose;
      const seconds = extrapolate(t);
      const fade = deadFade(t / duration);
      const incoming = posed(pose);
      const indices = incoming.order.concat(
        active.filter((i) => incoming.angles[i] === undefined),
      );
      const target = pose.root ?? IDENTITY_TRANSFORM;
      return {
        skeleton: pose.skeleton,
        joints: indices.map((index) => {
          const [flexion, abduction, twist] = readers[index]!(
            incoming.angles[index] ?? NEUTRAL,
            seconds,
            fade,
          );
          return {
            bone: AutoMovieEngineBoneNames[index]!,
            flexion,
            abduction,
            twist,
          };
        }),
        root: {
          translation: deadPosition(
            root.translation,
            source.velocity.linear,
            seconds,
            target.translation,
            fade,
          ),
          rotation: rootRotation(seconds, target.rotation, fade),
          scale: AutoMovieEngineVector3.prepareLerp(
            root.scale,
            target.scale,
          )(fade),
        },
        ...(source.pose.compression !== undefined ||
        pose.compression !== undefined
          ? {
              compression:
                (1 - fade) * (source.pose.compression ?? 0) +
                fade * (pose.compression ?? 0),
            }
          : {}),
      };
    };
  }

  /**
   * Smooths one rigid frame's cut as `prepareDeadBlend` smooths a pose's.
   *
   * Use it for a prop or a root. Where the incoming rate is known use
   * `prepareInertialTransform`. No refusal.
   *
   * Skill and seed change nothing here.
   *
   * Follows Holden 2023, "Dead Blending".
   *
   * @param props The outgoing state, the fade and the halflife.
   * @returns The frame for the seconds since the cut and the incoming frame
   *   then, metres.
   */
  export function prepareDeadTransform(
    props: IDeadTransform,
  ): (t: number, frame: IAutoMovieRigidTransform) => IAutoMovieRigidTransform {
    const { source, duration } = props;
    const extrapolate = prepareDeadSeconds(props.halflife);
    const rotate = prepareDeadRotation(
      source.transform.rotation,
      source.angularVelocity,
    );
    return (t, frame) => {
      if (t <= 0) return source.transform;
      if (t >= duration) return frame;
      const seconds = extrapolate(t);
      const fade = deadFade(t / duration);
      return {
        position: deadPosition(
          source.transform.position,
          source.velocity,
          seconds,
          frame.position,
          fade,
        ),
        rotation: rotate(seconds, frame.rotation, fade),
      };
    };
  }
}

/** Integral of the outgoing unit speed as it halves over each halflife. */
function prepareDeadSeconds(halflife: number): (t: number) => number {
  const decay = Math.LN2 / halflife;
  return decay === 0 ? (t) => t : (t) => -Math.expm1(-decay * t) / decay;
}

/** Holden's smoothstep cross-fade on the open transition interval. */
function deadFade(u: number): number {
  return u * u * (3 - 2 * u);
}

function deadPosition(
  from: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
  seconds: number,
  to: IAutoMovieVector3,
  fade: number,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.prepareLerp(
    AutoMovieEngineVector3.add(
      from,
      AutoMovieEngineVector3.scale(velocity, seconds),
    ),
    to,
  )(fade);
}

/** Integrate the fixed spatial spin before fading toward the live orientation. */
function prepareDeadRotation(
  from: IAutoMovieQuaternion,
  spin: IAutoMovieVector3,
): (
  seconds: number,
  to: IAutoMovieQuaternion,
  fade: number,
) => IAutoMovieQuaternion {
  const speed =
    Math.hypot(spin.x, spin.y, spin.z) / AutoMovieEngineQuaternion.DEG2RAD;
  const about = AutoMovieEngineQuaternion.prepareAxisAngle(spin);
  return (seconds, to, fade) =>
    AutoMovieEngineQuaternion.prepareSlerp(
      AutoMovieEngineQuaternion.multiply(about(speed * seconds), from),
      to,
    )(fade);
}

/*
 * Prepare the reading of a current articulation/root's rotation vector from one
 * inverse origin.
 */
function prepareSpin(
  from: IAutoMovieQuaternion,
): (rotation: IAutoMovieQuaternion) => IAutoMovieVector3 {
  return (rotation: IAutoMovieQuaternion): IAutoMovieVector3 =>
    AutoMovieEngineMotionSampling.samplePoseVelocityRotationVector(
      AutoMovieEngineQuaternion.multiply(rotation, from),
    );
}

const IDENTITY_TRANSFORM: IAutoMovieTransform =
  AutoMovieEngineTransform.identity();

/*
 * The zero vector, read where a pose or a rate leaves its own out.
 */
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

type PlaybackRead = (
  t: number,
) => AutoMovieEngineMotionSampling.IPlaybackSecond;

interface IPlaybackClock {
  readonly source: IAutoMovieMotionInterval;
  readonly parent: IAutoMovieMotionInterval;
  readonly pointSide: "before" | "after";
  readonly bind: AutoMovieEngineMotionSampling.IBindPlaybackSide;
}

interface IPlaybackBoundary {
  readonly inward: AutoMovieEngineMotionSampling.IPlaybackSecond;
  readonly both: AutoMovieEngineMotionSampling.IPlaybackSecond;
  readonly held: AutoMovieEngineMotionSampling.IPlaybackSecond;
}

function playbackBoundary(
  inward: AutoMovieEngineMotionSampling.IPlaybackSecond,
): IPlaybackBoundary {
  return {
    inward,
    both: { ...inward, rate: undefined },
    held: { ...inward, rate: 0 },
  };
}

function playbackRefusal<Kind extends string>(
  type: Kind,
  axis: string,
  value: number,
  fix: string,
): IAutoMovieEngineRefusal<Kind> {
  return { success: false, type, axis, value, feasible: null, fix };
}

function playbackSourceSide(
  side: AutoMovieMotionSampleSide,
  rate: number,
): AutoMovieMotionSampleSide {
  if (side === "both" || rate > 0) return side;
  return side === "before" ? "after" : "before";
}

function preparePlaybackClock(
  props: AutoMovieEngineMotionSampling.IPlaybackTime,
):
  | IAutoMovieMotionPreparationSuccess<IPlaybackClock>
  | IAutoMovieEngineRefusal<AutoMovieEngineMotionSampling.PlaybackTimeFailure> {
  const { source, parent, loop, placement, pointSide = "after" } = props;
  const { start, end }: IAutoMovieMotionInterval = source;
  const { start: open, end: close }: IAutoMovieMotionInterval = parent;
  const { offset, scale }: IAutoMovieMotionTimePlacement = placement;
  if (start > end)
    return playbackRefusal(
      "interval",
      "source.end",
      end,
      "Order the source interval.",
    );
  if (open > close)
    return playbackRefusal(
      "interval",
      "parent.end",
      close,
      "Order the parent window.",
    );
  const rate: number = 1 / scale;
  if (!(Math.abs(rate) > 0 && Math.abs(rate) < Infinity))
    return playbackRefusal(
      "scale",
      "placement.scale",
      scale,
      "Use an invertible scale with a representable rate.",
    );
  if (Math.abs(offset) === Infinity)
    return playbackRefusal(
      "scale",
      "placement.offset",
      offset,
      "Use a finite placement offset.",
    );

  const from: number = rate > 0 ? start : end;
  const to: number = rate > 0 ? end : start;
  const first: number = offset + scale * from;
  const last: number = offset + scale * to;
  const fixed: Omit<IPlaybackClock, "bind"> = {
    source: { start, end },
    parent: { start: open, end: close },
    pointSide,
  };
  if (loop !== "repeat" && loop !== "mirror") {
    if (from !== to && !(first < last))
      return playbackRefusal(
        "scale",
        "placement.scale",
        scale,
        "Separate the projected source endpoints.",
      );
    const bind: AutoMovieEngineMotionSampling.IBindPlaybackSide =
      prepareUnloopedPlayback(from, to, first, last, offset, rate);
    return { success: true, value: { ...fixed, bind } };
  }
  if (open === close && Math.abs(open) === Infinity)
    return playbackRefusal(
      "interval",
      "parent.start",
      open,
      "Use a finite parent second for a periodic point.",
    );

  const scaleMagnitude: number = Math.abs(scale);
  const sourceSpan: number = end - start;
  const span: number =
    sourceSpan < Infinity
      ? scaleMagnitude * sourceSpan
      : scaleMagnitude * end - scaleMagnitude * start;
  const halfSpan: number = span / 2;
  const halfFirst: number = first / 2;
  const seam: (leg: number) => number = (leg: number): number => {
    if (leg === 0) return first;
    if (leg === 1) return last;
    const distance: number = leg * span;
    return Math.abs(distance) < Infinity
      ? first + distance
      : (halfFirst + leg * halfSpan) * 2;
  };
  if (
    !(
      first < last &&
      span > 0 &&
      span < Infinity &&
      seam(-1) < first &&
      last < seam(2)
    )
  )
    return playbackRefusal(
      "loop",
      "source",
      span,
      "Use a positive source leg with distinct projected seams.",
    );

  const legAt: (t: number) => number = preparePlaybackSlot(first, span, seam);
  for (const boundary of [open, close]) {
    if (Math.abs(boundary) === Infinity) continue;
    const leg: number = legAt(boundary);
    const opening: number = seam(leg);
    if (
      !(
        Number.isSafeInteger(leg - 1) &&
        Number.isSafeInteger(leg + 1) &&
        seam(leg - 1) < opening &&
        opening <= boundary &&
        boundary < seam(leg + 1)
      )
    )
      return playbackRefusal(
        "loop",
        "parent",
        boundary,
        "Use a window whose projected legs are distinguishable.",
      );
  }
  const bind: AutoMovieEngineMotionSampling.IBindPlaybackSide =
    preparePeriodicPlayback(
      from,
      to,
      rate,
      span,
      loop === "mirror",
      first,
      last,
      seam,
      legAt,
    );
  return { success: true, value: { ...fixed, bind } };
}

function prepareUnloopedPlayback(
  from: number,
  to: number,
  first: number,
  last: number,
  offset: number,
  rate: number,
): AutoMovieEngineMotionSampling.IBindPlaybackSide {
  if (from === to) {
    const point: AutoMovieEngineMotionSampling.IPlaybackSecond = {
      time: from,
      side: "both",
      rate: 0,
    };
    const read: PlaybackRead =
      (): AutoMovieEngineMotionSampling.IPlaybackSecond => point;
    return (): PlaybackRead => read;
  }
  const opening: IPlaybackBoundary = playbackBoundary({
    time: from,
    side: playbackSourceSide("after", rate),
    rate,
  });
  const closing: IPlaybackBoundary = playbackBoundary({
    time: to,
    side: playbackSourceSide("before", rate),
    rate,
  });
  const sourceOffset: number = offset * rate;
  return (side: AutoMovieMotionSampleSide): PlaybackRead => {
    const sourceSide: AutoMovieMotionSampleSide = playbackSourceSide(
      side,
      rate,
    );
    const atFirst: AutoMovieEngineMotionSampling.IPlaybackSecond =
      side === "after"
        ? opening.inward
        : side === "before"
          ? opening.held
          : opening.both;
    const atLast: AutoMovieEngineMotionSampling.IPlaybackSecond =
      side === "before"
        ? closing.inward
        : side === "after"
          ? closing.held
          : closing.both;
    return (t: number): AutoMovieEngineMotionSampling.IPlaybackSecond => {
      if (t <= first) return t === first ? atFirst : opening.held;
      if (t >= last) return t === last ? atLast : closing.held;
      const displacement: number = t - offset;
      return {
        time:
          Math.abs(displacement) < Infinity
            ? displacement * rate
            : t * rate - sourceOffset,
        side: sourceSide,
        rate,
      };
    };
  };
}

/* Locate the slot by its projected instant, even if the quotient rounded. */
function preparePlaybackSlot(
  base: number,
  step: number,
  at: (slot: number) => number,
): (t: number) => number {
  return (t: number): number => {
    const difference: number = t - base;
    const quotient: number =
      Math.abs(difference) < Infinity
        ? difference / step
        : t / step - base / step;
    const slot: number = Math.floor(quotient);
    if (t < at(slot)) return slot - 1;
    return t >= at(slot + 1) ? slot + 1 : slot;
  };
}

/*
 * Godot 7c97c297 Animation::track_get_key_indices_in_range separates the
 * closing and opening ranges at a wrap. Blender 93044e11
 * nlastrip_get_frame_actionclip reads the closing leg at the final whole repeat.
 * Use exact projected seam seconds and the selected approach.
 */
function preparePeriodicPlayback(
  from: number,
  to: number,
  rate: number,
  span: number,
  mirror: boolean,
  first: number,
  last: number,
  seam: (leg: number) => number,
  legAt: (t: number) => number,
): AutoMovieEngineMotionSampling.IBindPlaybackSide {
  const end: AutoMovieEngineMotionSampling.IPlaybackSecond = {
    time: to,
    side: playbackSourceSide("before", rate),
    rate,
  };
  const start: AutoMovieEngineMotionSampling.IPlaybackSecond = {
    time: from,
    side: playbackSourceSide("after", rate),
    rate,
  };
  const openingBoth: AutoMovieEngineMotionSampling.IPlaybackSecond = {
    ...start,
    rate: undefined,
  };
  const closingBoth: AutoMovieEngineMotionSampling.IPlaybackSecond = {
    ...end,
    rate: undefined,
  };
  const reversedStart: AutoMovieEngineMotionSampling.IPlaybackSecond = {
    ...end,
    rate: -rate,
  };
  const reversedEnd: AutoMovieEngineMotionSampling.IPlaybackSecond = {
    ...start,
    rate: -rate,
  };
  const period: number = mirror ? 2 * span : span;
  return (side: AutoMovieMotionSampleSide): PlaybackRead => {
    const forwardSide: AutoMovieMotionSampleSide = playbackSourceSide(
      side,
      rate,
    );
    const reverseSide: AutoMovieMotionSampleSide = playbackSourceSide(
      side,
      -rate,
    );
    const forwardJoin: AutoMovieEngineMotionSampling.IPlaybackSecond =
      side === "both"
        ? openingBoth
        : side === "after"
          ? start
          : mirror
            ? reversedEnd
            : end;
    const reverseJoin: AutoMovieEngineMotionSampling.IPlaybackSecond =
      side === "both" ? closingBoth : side === "after" ? reversedStart : end;
    return (t: number): AutoMovieEngineMotionSampling.IPlaybackSecond => {
      if (t === first) return forwardJoin;
      if (t === last) return mirror ? reverseJoin : forwardJoin;
      if (first < t && t < last) {
        const elapsed: number = t - first;
        const remaining: number = last - t;
        return {
          time:
            elapsed <= remaining
              ? from + elapsed * rate
              : to - remaining * rate,
          side: forwardSide,
          rate,
        };
      }
      const leg: number = legAt(t);
      const opening: number = seam(leg);
      const closing: number = seam(leg + 1);
      let reversed: boolean = mirror && leg % 2 !== 0;
      let elapsed: number = t - opening;
      let remaining: number = closing - t;
      if (!(Number.isSafeInteger(leg) && opening <= t && t < closing)) {
        const displacement: number = t - first;
        const remainder: number =
          Math.abs(displacement) < Infinity
            ? displacement % period
            : ((t % period) - (first % period)) % period;
        const phase: number = remainder < 0 ? remainder + period : remainder;
        reversed = mirror && phase >= span;
        elapsed = reversed ? phase - span : phase;
        remaining = span - elapsed;
      }
      if (elapsed === 0) return reversed ? reverseJoin : forwardJoin;
      const slope: number = reversed ? -rate : rate;
      const time: number =
        elapsed <= remaining
          ? (reversed ? to : from) + elapsed * slope
          : (reversed ? from : to) - remaining * slope;
      return { time, side: reversed ? reverseSide : forwardSide, rate: slope };
    };
  };
}

/*
 * Prepare the clamped or wrapped key or eased segment for the requested
 * projection.
 */
function prepareReadMotion<T>(
  motion: IAutoMovieMotion,
  endpoint: (key: IAutoMovieKeyframe, index: number) => T,
  interior: (
    lo: IAutoMovieKeyframe,
    hi: IAutoMovieKeyframe,
    index: number,
  ) => (u: number) => T,
): (t: number) => T {
  const frames: readonly IAutoMovieKeyframe[] = motion.keyframes.map(
    (key: IAutoMovieKeyframe): IAutoMovieKeyframe => ({ ...key }),
  );
  if (frames.length === 0)
    throw new Error(`motion "${motion.id}" must have keyframes to sample`);

  const playback: ReturnType<
    typeof AutoMovieEngineMotionSampling.preparePlaybackTime
  > = AutoMovieEngineMotionSampling.preparePlaybackTime({
    source: { start: 0, end: Math.max(0, motion.duration) },
    placement: { offset: 0, scale: 1 },
    loop: motion.duration > 0 ? motion.loop : "none",
    parent: { start: -Infinity, end: Infinity },
  });
  if (!playback.success) throw new Error(playback.fix);
  const clipTime: PlaybackRead = playback.value("after");
  const first: IAutoMovieKeyframe = frames[0]!;
  const last: IAutoMovieKeyframe = frames[frames.length - 1]!;
  const segments: ((t: number) => T)[] = [];
  for (let k: number = 0; k + 1 < frames.length; ++k)
    segments.push(
      prepareSegment(
        frames[k]!,
        frames[k + 1]!,
        interior(frames[k]!, frames[k + 1]!, k),
      ),
    );
  // Precondition: the clip has strictly increasing keyframe times (the contract
  // validateMotion enforces), so the binary search lands on a segment with a
  // positive span.
  const segmentOf: (t: number) => number =
    AutoMovieEngineKeyframeSearch.prepareSegment(
      frames.length,
      (index: number): number => frames[index]!.time,
      "next",
    );
  return (t: number): T => {
    const local: number = clipTime(t).time;
    if (local <= first.time) return endpoint(first, 0);
    if (local >= last.time) return endpoint(last, frames.length - 1);
    return segments[segmentOf(local)]!(local);
  };
}

/*
 * One eased segment between two keys, by the clip's second.
 */
function prepareSegment<T>(
  lo: IAutoMovieKeyframe,
  hi: IAutoMovieKeyframe,
  interior: (u: number) => T,
): (t: number) => T {
  const start: number = lo.time;
  const span: number = hi.time - lo.time;
  const ease: (ratio: number) => number =
    lo.easing === "cubicBezier" && lo.bezier !== null
      ? AutoMovieEngineMotionSampling.prepareCubicBezierEasing(lo.bezier)
      : AutoMovieEngineMotionSampling.prepareEase(lo.easing);
  return (t: number): T => interior(ease((t - start) / span));
}

function preparePoseAtKey(
  motion: IAutoMovieMotion,
): (key: IAutoMovieKeyframe) => IAutoMoviePose {
  const skeleton: string = motion.skeleton;
  return (key: IAutoMovieKeyframe): IAutoMoviePose => ({
    ...key.pose,
    skeleton,
  });
}

function preparePoseBetween(
  motion: IAutoMovieMotion,
): (
  lo: IAutoMovieKeyframe,
  hi: IAutoMovieKeyframe,
) => (u: number) => IAutoMoviePose {
  return (
    lo: IAutoMovieKeyframe,
    hi: IAutoMovieKeyframe,
  ): ((u: number) => IAutoMoviePose) =>
    prepareInterpolatePose(motion.skeleton, lo.pose, hi.pose);
}

function rootAtKey(key: IAutoMovieKeyframe): IAutoMovieTransform | null {
  return key.pose.root;
}

function prepareRootBetween(
  lo: IAutoMovieKeyframe,
  hi: IAutoMovieKeyframe,
): (u: number) => IAutoMovieTransform | null {
  return prepareLerpTransform(lo.pose.root, hi.pose.root);
}

function prepareInterpolateKeys(
  motion: IAutoMovieMotion,
): (
  lo: IAutoMovieKeyframe,
  hi: IAutoMovieKeyframe,
) => (u: number) => IAutoMovieMotionSample {
  return (
    lo: IAutoMovieKeyframe,
    hi: IAutoMovieKeyframe,
  ): ((u: number) => IAutoMovieMotionSample) => {
    const pose: (u: number) => IAutoMoviePose = prepareInterpolatePose(
      motion.skeleton,
      lo.pose,
      hi.pose,
    );
    const expression: (u: number) => IAutoMovieExpression | null =
      prepareInterpolateExpression(lo.expression, hi.expression);
    return (u: number): IAutoMovieMotionSample => ({
      pose: pose(u),
      expression: expression(u),
    });
  };
}

function prepareMotionSample(
  motion: IAutoMovieMotion,
): (key: IAutoMovieKeyframe) => IAutoMovieMotionSample {
  const pose: (key: IAutoMovieKeyframe) => IAutoMoviePose =
    preparePoseAtKey(motion);
  return (key: IAutoMovieKeyframe): IAutoMovieMotionSample => ({
    pose: pose(key),
    expression: key.expression,
  });
}

function prepareInterpolatePose(
  skeleton: string,
  a: IAutoMoviePose,
  b: IAutoMoviePose,
): (u: number) => IAutoMoviePose {
  // Each pose's last record of a bone, by the bone's index.
  const from: (IAutoMovieJointPose | undefined)[] = [];
  for (const joint of a.joints)
    from[AutoMovieEngineBoneIndex[joint.bone]] = joint;
  const to: (IAutoMovieJointPose | undefined)[] = [];
  for (const joint of b.joints)
    to[AutoMovieEngineBoneIndex[joint.bone]] = joint;
  const placed: (ILerpJoint | undefined)[] = [];
  const order: ILerpJoint[] = [];
  for (const { bone } of [...a.joints, ...b.joints]) {
    const index: number = AutoMovieEngineBoneIndex[bone];
    if (placed[index] !== undefined) continue;
    const lo: IAutoMovieJointPose | undefined = from[index];
    const hi: IAutoMovieJointPose | undefined = to[index];
    const joint: ILerpJoint = {
      bone,
      flexion: prepareLerpAxis(lo?.flexion ?? null, hi?.flexion ?? null),
      abduction: prepareLerpAxis(lo?.abduction ?? null, hi?.abduction ?? null),
      twist: prepareLerpAxis(lo?.twist ?? null, hi?.twist ?? null),
    };
    placed[index] = joint;
    order.push(joint);
  }
  const root: (u: number) => IAutoMovieTransform | null = prepareLerpTransform(
    a.root,
    b.root,
  );
  return (u: number): IAutoMoviePose => ({
    skeleton,
    root: root(u),
    joints: order.map(
      (joint: ILerpJoint): IAutoMovieJointPose => ({
        bone: joint.bone,
        flexion: joint.flexion(u),
        abduction: joint.abduction(u),
        twist: joint.twist(u),
      }),
    ),
  });
}

/* One joint between two keys: each axis by the segment's parameter. */
interface ILerpJoint {
  bone: AutoMovieHumanoidBone;
  flexion: (u: number) => number | null;
  abduction: (u: number) => number | null;
  twist: (u: number) => number | null;
}

/*
 * Prepare one axis; `null` is treated as 0 but preserved when both sides are
 * null.
 */
function prepareLerpAxis(
  a: number | null,
  b: number | null,
): (u: number) => number | null {
  if (a === null && b === null) return (): null => null;
  const from: number = a ?? 0;
  const travel: number = (b ?? 0) - (a ?? 0);
  return (u: number): number => from + travel * u;
}

function prepareLerpTransform(
  a: IAutoMovieTransform | null,
  b: IAutoMovieTransform | null,
): (u: number) => IAutoMovieTransform | null {
  if (a === null && b === null) return (): null => null;
  const from: IAutoMovieTransform = a ?? IDENTITY_TRANSFORM;
  const to: IAutoMovieTransform = b ?? IDENTITY_TRANSFORM;
  const translation: (u: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(from.translation, to.translation);
  const rotation: (u: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareSlerp(from.rotation, to.rotation);
  const scale: (u: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(from.scale, to.scale);
  return (u: number): IAutoMovieTransform => ({
    translation: translation(u),
    rotation: rotation(u),
    scale: scale(u),
  });
}

function prepareInterpolateExpression(
  a: IAutoMovieExpression | null,
  b: IAutoMovieExpression | null,
): (u: number) => IAutoMovieExpression | null {
  // `null` is the NEUTRAL side (intensity 0 of the authored preset), blended
  // toward like a resting joint axis (`lerpAxis` null → 0) or a resting
  // transform (`prepareLerpTransform` null → identity), the same "unauthored
  // side" convention this file uses everywhere else. An expression authored only
  // at the far keyframe therefore RAMPS in from neutral instead of popping to
  // full at the segment start, and one authored only at the near keyframe fades
  // out to neutral (#1245-round-2 R2-8). Only when neither side is authored is
  // there no expression to sample.
  if (a === null && b === null) return (): null => null;
  const ea: IAutoMovieExpression = a ?? neutralExpression(b!.preset);
  const eb: IAutoMovieExpression = b ?? neutralExpression(a!.preset);
  // Same preset → blend smoothly; differing presets → switch at the midpoint.
  if (ea.preset !== eb.preset)
    return (u: number): IAutoMovieExpression => (u < 0.5 ? ea : eb);
  const rise: number = eb.intensity - ea.intensity;
  const blendshapes: (u: number) => IAutoMovieBlendshapeChannel[] | null =
    prepareBlendChannels(ea, eb);
  return (u: number): IAutoMovieExpression => ({
    preset: ea.preset,
    intensity: ea.intensity + rise * u,
    blendshapes: blendshapes(u),
  });
}

/*
 * The rest expression of a preset: present but with zero intensity/channels.
 */
function neutralExpression(
  preset: AutoMovieExpressionPreset,
): IAutoMovieExpression {
  return {
    preset,
    intensity: 0,
    blendshapes: null,
  };
}

function prepareBlendChannels(
  a: IAutoMovieExpression,
  b: IAutoMovieExpression,
): (u: number) => IAutoMovieBlendshapeChannel[] | null {
  if (a.blendshapes === null && b.blendshapes === null) return (): null => null;
  // The channels in the order they first appear, each authored name resolved
  // here: the last weight `a` gives it and every weight `b` gives it.
  const listed: IAutoMovieBlendshapeChannel[] = [
    ...(a.blendshapes ?? []),
    ...(b.blendshapes ?? []),
  ];
  const blended: IBlendedChannel[] = listed
    .filter(
      (each: IAutoMovieBlendshapeChannel, place: number): boolean =>
        listed.findIndex(
          (first: IAutoMovieBlendshapeChannel): boolean =>
            first.channel === each.channel,
        ) === place,
    )
    .map(
      ({ channel }: IAutoMovieBlendshapeChannel): IBlendedChannel => ({
        channel,
        from:
          (a.blendshapes ?? [])
            .filter(
              (each: IAutoMovieBlendshapeChannel): boolean =>
                each.channel === channel,
            )
            .at(-1)?.weight ?? 0,
        to: (b.blendshapes ?? [])
          .filter(
            (each: IAutoMovieBlendshapeChannel): boolean =>
              each.channel === channel,
          )
          .map((each: IAutoMovieBlendshapeChannel): number => each.weight),
      }),
    );
  return (u: number): IAutoMovieBlendshapeChannel[] =>
    blended.map(
      ({ channel, from, to }: IBlendedChannel): IAutoMovieBlendshapeChannel => {
        let weight: number = from * (1 - u);
        for (const each of to) weight += each * u;
        return { channel, weight };
      },
    );
}

/* One channel between two keys: its near weight and its far weights. */
interface IBlendedChannel {
  channel: AutoMovieArkitChannel;
  from: number;
  to: readonly number[];
}

/*
 * A joint's clinical angles: flexion, abduction and twist.
 */
type Angles = [number, number, number];

/*
 * The angles of a bone a pose leaves out.
 */
const NEUTRAL: Angles = [0, 0, 0];

/*
 * A pose's angles by bone index, its last record of a bone and zero for an axis
 * left out, and its bones' indices in the order they first appear.
 */
interface IPosed {
  order: number[];
  angles: (Angles | undefined)[];
}

function posed(pose: IAutoMoviePose): IPosed {
  const order: number[] = [];
  const angles: (Angles | undefined)[] = [];
  for (const joint of pose.joints) {
    const index: number = AutoMovieEngineBoneIndex[joint.bone];
    if (angles[index] === undefined) order.push(index);
    angles[index] = [
      joint.flexion ?? 0,
      joint.abduction ?? 0,
      joint.twist ?? 0,
    ];
  }
  return { order, angles };
}

/*
 * The polynomial of a cubic Bézier axis from 0 to 1 through two controls, and
 * its slope.
 */
interface IBezier {
  value: (s: number) => number;
  slope: (s: number) => number;
}

function prepareBezier(a: number, b: number): IBezier {
  const c: number = 3 * a;
  const d: number = 3 * (b - a) - c;
  const e: number = 1 - c - d;
  return {
    value: (s: number): number => ((e * s + d) * s + c) * s,
    slope: (s: number): number => (3 * e * s + 2 * d) * s + c,
  };
}

function clampRatio(ratio: number): number {
  return Math.min(1, Math.max(0, ratio));
}

/*
 * The bisections whose final bracket width the fallback closes to.
 */
const BEZIER_HALVINGS: number = 32;

interface ICubicBezierEasingClosed {
  low: number;
  high: number;
}

function relativeRotationVector(
  from: IAutoMovieQuaternion,
  to: IAutoMovieQuaternion,
): IAutoMovieVector3 {
  return AutoMovieEngineMotionSampling.samplePoseVelocityRotationVector(
    AutoMovieEngineQuaternion.multiply(
      to,
      AutoMovieEngineQuaternion.inverse(from),
    ),
  );
}

/* Bollo's factored quintic in the time remaining until the offset settles. */
interface IInertialDecay {
  end: number;
  b: number;
  c: number;
}

function prepareInertialDecay(
  offset: number,
  velocity: number,
  duration: number,
  through: boolean | undefined,
): IInertialDecay {
  if (duration <= 0)
    throw new Error("Inertialization needs a positive duration");
  const end: number =
    !through && offset * velocity < 0
      ? Math.min(duration, (-5 * offset) / velocity)
      : duration;
  if (end <= 0) return { end: 0, b: 0, c: 0 };
  const end4: number = end * end * end * end;
  return {
    end,
    b: (5 * offset + velocity * end) / end4,
    c: -(4 * offset + velocity * end) / (end4 * end),
  };
}

/* Sample the offset alone when the consumer only places a frame. */
function prepareInertialValue(
  offset: number,
  velocity: number,
  duration: number,
  through: boolean,
): (t: number) => number {
  const { end, b, c }: IInertialDecay = prepareInertialDecay(
    offset,
    velocity,
    duration,
    through,
  );
  if (end <= 0) return (): number => 0;
  return (t: number): number => {
    if (t >= end) return 0;
    const s: number = end - Math.max(0, t);
    return s * s * s * s * (b + c * s);
  };
}

/*
 * Prepare the decay of a vector's offset, per axis.
 */
function prepareDecay(
  x: IAutoMovieVector3,
  v: IAutoMovieVector3,
  duration: number,
  through: boolean,
): (t: number) => IAutoMovieVector3 {
  const alongX: (t: number) => number = prepareInertialValue(
    x.x,
    v.x,
    duration,
    through,
  );
  const alongY: (t: number) => number = prepareInertialValue(
    x.y,
    v.y,
    duration,
    through,
  );
  const alongZ: (t: number) => number = prepareInertialValue(
    x.z,
    v.z,
    duration,
    through,
  );
  return (t: number): IAutoMovieVector3 => ({
    x: alongX(t),
    y: alongY(t),
    z: alongZ(t),
  });
}

/*
 * Prepare the decay of a hinge's angle offsets, per angle.
 */
function prepareHinged(
  x: Angles,
  v: Angles,
  duration: number,
  through: boolean,
): (t: number) => Angles {
  const flexion: (t: number) => number = prepareInertialValue(
    x[0],
    v[0],
    duration,
    through,
  );
  const abduction: (t: number) => number = prepareInertialValue(
    x[1],
    v[1],
    duration,
    through,
  );
  const twist: (t: number) => number = prepareInertialValue(
    x[2],
    v[2],
    duration,
    through,
  );
  return (t: number): Angles => [flexion(t), abduction(t), twist(t)];
}

/*
 * Prepare the decayed rotation-vector exponential, including the original
 * near-zero branch.
 */
function prepareDecayedOffset(
  x: IAutoMovieVector3,
  v: IAutoMovieVector3,
  duration: number,
  through: boolean,
): (t: number) => IAutoMovieQuaternion | null {
  const decay: (t: number) => IAutoMovieVector3 = prepareDecay(
    x,
    v,
    duration,
    through,
  );
  return (t: number): IAutoMovieQuaternion | null => {
    const turn: IAutoMovieVector3 = decay(t);
    const angle: number = Math.hypot(turn.x, turn.y, turn.z);
    return angle < 1e-12 ? null : readRotationVectorExponential(turn, angle);
  };
}

/* One bone's summed layers, per axis. */
interface IAxisAccumulator {
  bone: AutoMovieHumanoidBone;
  flexion: IAxisSum;
  abduction: IAxisSum;
  twist: IAxisSum;
}

interface IAxisSum {
  /*
   * Summed weight of the layers that set the axis (non-null).
   */
  weight: number;
  /*
   * Summed weight×value of those layers.
   */
  weighted: number;
}

/* Add one layer's value of an axis to its sum. */
function accumulate(sum: IAxisSum, weight: number, value: number | null): void {
  if (value === null) return;
  sum.weight += weight;
  sum.weighted += weight * value;
}

/* The blended value of an axis, null where no layer sets it. */
function accumulated(sum: IAxisSum): number | null {
  return sum.weight > 0 ? sum.weighted / sum.weight : null;
}
