import {
  AutoMovieArkitChannel,
  type AutoMovieEasing,
  AutoMovieExpressionPreset,
  AutoMovieHumanoidBone,
  type AutoMovieMotionSampleSide,
  IAutoMovieBlendshapeChannel,
  IAutoMovieExpression,
  type IAutoMovieInertializeOffset,
  IAutoMovieJointPose,
  IAutoMovieKeyframe,
  type IAutoMovieMinimumJerk,
  IAutoMovieMotion,
  type IAutoMovieMotionFrameSample,
  type IAutoMovieMotionSample,
  IAutoMoviePose,
  type IAutoMoviePoseJointCodec,
  type IAutoMoviePoseLayer,
  type IAutoMoviePoseRig,
  type IAutoMoviePoseState,
  type IAutoMovieQuaternion,
  type IAutoMovieRandom,
  type IAutoMovieRigidTransform,
  IAutoMovieTransform,
  type IAutoMovieVector3,
} from "@automovie/interface";

import { pendingKernel } from "../internal/pendingKernel";
import { poseJointCodecImplementation } from "../kinematics/internal/poseJointCodecImplementation";
import { AutoMovieEngineBoneIndex } from "../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineTransform } from "../math/AutoMovieEngineTransform";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { normalizeClipTime } from "../math/internal/normalizeClipTime";
import { AutoMovieEngineRomTolerance } from "../rom/AutoMovieEngineRomTolerance";
import { carriedClockShare } from "./internal/carriedClockShare";
import { SeededSmoothNoiseInternal } from "./internal/SeededSmoothNoiseInternal";

/** Public operations for Auto Movie Engine Motion Sampling. */
export namespace AutoMovieEngineMotionSampling {
  /**
   * The quintic displacement per unit initial velocity, carried into a path
   * that starts at rest. The value and its first derivative vanish at the cut
   * and at the end; the initial slope is one.
   */
  export function carriedRate(duration: number, elapsed: number): number {
    const u: number = carriedClockShare(duration, elapsed, "rate");
    const u3: number = u * u * u;
    return duration * (u - 6 * u3 + 8 * u3 * u - 3 * u3 * u * u);
  }

  /** The peak of {@link carriedRate}, in durations. */
  export function carriedRatePeak(): number {
    return 16 / 81;
  }

  /** The quintic displacement per unit initial acceleration, carried into rest. */
  export function carriedAcceleration(
    duration: number,
    elapsed: number,
  ): number {
    const u: number = carriedClockShare(duration, elapsed, "acceleration");
    const rest: number = 1 - u;
    return (duration * duration * u * u * rest * rest * rest) / 2;
  }

  /** The peak of {@link carriedAcceleration}, in squared durations. */
  export function carriedAccelerationPeak(): number {
    return 54 / 3125;
  }

  /**
   * Read deterministic seeded smooth variation over one fixed action window. It
   * vanishes with its first two derivatives at both endpoints.
   */
  export function seededSmoothNoise(
    random: IAutoMovieRandom,
    u: number,
    duration: number,
    maxFrequency: number,
    terms: number = 4,
  ): number {
    SeededSmoothNoiseInternal.admit(duration, maxFrequency, terms);
    if (u <= 0 || u >= 1) return 0;
    let sum: number = 0;
    for (let k: number = 0; k < terms; k++) {
      const frequency: number = maxFrequency * (0.3 + 0.7 * random.float(2 * k));
      const phase: number = 2 * Math.PI * random.float(2 * k + 1);
      sum += SeededSmoothNoiseInternal.oscillation(
        2 * Math.PI * frequency,
        phase,
        u,
        duration,
      );
    }
    return SeededSmoothNoiseInternal.windowed(sum, u, Math.sqrt(terms));
  }

  /** Prepare a repeated seeded smooth-noise read over fixed window parameters. */
  export function seededSmoothNoisePrepare(
    random: IAutoMovieRandom,
    duration: number,
    maxFrequency: number,
    terms: number = 4,
  ): (u: number) => number {
    SeededSmoothNoiseInternal.admit(duration, maxFrequency, terms);
    const rates: number[] = [];
    const phases: number[] = [];
    for (let k: number = 0; k < terms; ++k) {
      const frequency: number =
        maxFrequency * (0.3 + 0.7 * random.float(2 * k));
      rates.push(2 * Math.PI * frequency);
      phases.push(2 * Math.PI * random.float(2 * k + 1));
    }
    const normalizer: number = Math.sqrt(terms);
    return (u: number): number => {
      if (u <= 0 || u >= 1) return 0;
      let sum: number = 0;
      for (let k: number = 0; k < terms; ++k)
        sum += SeededSmoothNoiseInternal.oscillation(
          rates[k]!,
          phases[k]!,
          u,
          duration,
        );
      return SeededSmoothNoiseInternal.windowed(sum, u, normalizer);
    };
  }

  /**
   * A pose and its rate of change at one instant, read from the pure function of
   * time that produces it.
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
   * (AutoMovieEngineKinematics.poseJointCodec), never from the angle rates: at an angle chart's
   * gimbal the angle rates of a smooth rotation are unbounded, while its angular
   * velocity is not.
   *
   * A pose whose limbs are fitted to targets carries each fit's resolution into
   * the difference, divided by `h`. With `continued`, the rate is read from the
   * instant's own fits continued to its neighbours (each seeded with the
   * instant's choice and refined to samplePoseVelocity.tolerance,
   * `IAutoMovieSwivelNear`), the instant's sample included, while the pose
   * returned is still `sample`'s: the difference then sees the motion, not the
   * fits' resolution, and a fit whose best basin changes inside the step is read
   * on the branch the instant is on.
   * @param sample The pose as a pure function of seconds.
   * @param seconds The instant.
   * @param step The difference interval `h`, seconds; 1 ms by default.
   * @param side Which side of the instant the motion is read from: both by
   * default.
   * @param rig The rig the joints' angles are read through for `spins`; the
   * default basis with rest-relative angles when omitted.
   * @param continued The pose as a pure function of seconds with every fit
   * continued from the instant's, the rate's samples; `sample` when omitted.
   * @param prepared Optional same-rig codec or lazy getter, demanded only after
   * the actual samples and joint-rate indexing.
   * @returns The pose at the instant and its velocity.
   */
  export function samplePoseVelocity(
    sample: (seconds: number) => IAutoMoviePose,
    seconds: number,
    step: number = 1e-3,
    side: AutoMovieMotionSampleSide = "both",
    rig?: IAutoMoviePoseRig,
    continued?: (seconds: number) => IAutoMoviePose,
    prepared?:
      | IAutoMoviePoseJointCodec.ICodec
      | (() => IAutoMoviePoseJointCodec.ICodec),
  ): IAutoMoviePoseState {
    if (step <= 0) throw new Error("A velocity step is positive");
    const pose: IAutoMoviePose = sample(seconds);

    // The rate's samples: the instant and two beside it, continued from the
    // instant's fits when `continued` is given, and the weights of the difference
    // `(near * f(a) + far * f(b) + here * f(t)) / 2h`.
    const read: (seconds: number) => IAutoMoviePose = continued ?? sample;
    const instant: IAutoMoviePose =
      continued === undefined ? pose : continued(seconds);
    const sign: number = side === "before" ? -1 : 1;
    const a: IAutoMoviePose = read(seconds + sign * step);
    const b: IAutoMoviePose = read(
      side === "both" ? seconds - step : seconds + 2 * sign * step,
    );
    const near: number = side === "both" ? 1 : 4 * sign;
    const far: number = side === "both" ? -1 : -sign;
    const here: number = side === "both" ? 0 : -3 * sign;
    function rate(x: number, y: number, z: number): number {
      return (near * x + far * y + here * z) / (2 * step);
    }

    const bones: AutoMovieHumanoidBone[] = articulatedBones([
      ...a.joints,
      ...b.joints,
      ...instant.joints,
    ]);
    const joints: ([number, number, number] | undefined)[] = [];
    for (const bone of bones) {
      const x: [number, number, number] = jointAngles(a, bone);
      const y: [number, number, number] = jointAngles(b, bone);
      const z: [number, number, number] = jointAngles(instant, bone);
      joints[AutoMovieEngineBoneIndex[bone]] = [
        rate(x[0], y[0], z[0]),
        rate(x[1], y[1], z[1]),
        rate(x[2], y[2], z[2]),
      ];
    }

    // Joint spins: the rotation vectors of each articulation at the two samples
    // beside the instant, from the same origin sample as the root's below.
    const codec: IAutoMoviePoseJointCodec.ICodec =
      prepared === undefined
        ? poseJointCodecImplementation.create(rig)
        : typeof prepared === "function"
          ? prepared()
          : prepared;
    const spins: (IAutoMovieVector3 | undefined)[] = [];
    for (const bone of bones) {
      const from: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
        codec.rotation(bone, jointAngles(side === "both" ? b : instant, bone)),
      );
      const x: IAutoMovieVector3 = spinFrom(
        codec.rotation(bone, jointAngles(a, bone)),
        from,
      );
      const y: IAutoMovieVector3 = spinFrom(
        codec.rotation(bone, jointAngles(b, bone)),
        from,
      );
      spins[AutoMovieEngineBoneIndex[bone]] = {
        x: rate(x.x, y.x, 0),
        y: rate(x.y, y.y, 0),
        z: rate(x.z, y.z, 0),
      };
    }

    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const at: IAutoMovieVector3 = a.root?.translation ?? zero;
    const bt: IAutoMovieVector3 = b.root?.translation ?? zero;
    const pt: IAutoMovieVector3 = instant.root?.translation ?? zero;

    // Rotation vectors are taken from the far sample when reading both sides,
    // where the near one's is the whole turn, and from the instant otherwise.
    const origin: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      (side === "both" ? b : instant).root?.rotation ??
        AutoMovieEngineQuaternion.identity(),
    );
    const ar: IAutoMovieVector3 = spinFrom(
      a.root?.rotation ?? AutoMovieEngineQuaternion.identity(),
      origin,
    );
    const br: IAutoMovieVector3 = spinFrom(
      b.root?.rotation ?? AutoMovieEngineQuaternion.identity(),
      origin,
    );
    return {
      pose,
      velocity: {
        joints,
        spins,
        linear: {
          x: rate(at.x, bt.x, pt.x),
          y: rate(at.y, bt.y, pt.y),
          z: rate(at.z, bt.z, pt.z),
        },
        angular: {
          x: rate(ar.x, br.x, 0),
          y: rate(ar.y, br.y, 0),
          z: rate(ar.z, br.z, 0),
        },
      },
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
   * Sample caller-admitted clinical motion at seconds using clamped or looping
   * clip time and the outgoing segment's easing. Ordered keyframes and valid
   * pose/easing data are validateMotion's premise. End samples shallowly share
   * frame data; interior samples interpolate joints, roots and expressions,
   * treating unauthored values as neutral.
   */
  export function sampleMotion(
    motion: IAutoMovieMotion,
    seconds: number,
  ): IAutoMovieMotionSample {
    return readMotionAt(motion, seconds, motionSample, interpolateKeys);
  }

  /**
   * Sample the clinical pose of admitted motion at clip-local seconds. This
   * uses the full sample's skeleton, joint order, easing and neutral values.
   * Endpoint pose wrappers borrow their key's joints and root.
   */
  export function samplePose(
    motion: IAutoMovieMotion,
    seconds: number,
  ): IAutoMoviePose {
    return readMotionAt(motion, seconds, poseAtKey, poseBetween);
  }

  /**
   * Sample the root of an admitted motion, borrowing endpoint transforms.
   */
  export function sampleRoot(
    motion: IAutoMovieMotion,
    seconds: number,
  ): IAutoMovieTransform | null {
    return readMotionAt(motion, seconds, rootAtKey, rootBetween);
  }

  /**
   * Evaluate a CSS-style cubic Bézier easing `[x1, y1, x2, y2]` at progress
   * `t`.
   *
   * Solves the parametric x(s) = t for the curve parameter `s` (Newton with a
   * bisection fallback), then returns y(s). Endpoints are fixed at (0,0)–(1,1).
   * The caller supplies CSS-legal x controls in [0,1], as validateMotion
   * requires; finite y controls may overshoot the output interval. Progress is
   * clamped to [0,1].
   */
  export function cubicBezierEasing(
    control: readonly [number, number, number, number],
    t: number,
  ): number {
    const [x1, y1, x2, y2]: readonly [number, number, number, number] = control;
    const x: number = Math.min(1, Math.max(0, t));
    function bez(a: number, b: number, s: number): number {
      const c: number = 3 * a;
      const d: number = 3 * (b - a) - c;
      const e: number = 1 - c - d;
      return ((e * s + d) * s + c) * s;
    }
    function dbez(a: number, b: number, s: number): number {
      const c: number = 3 * a;
      const d: number = 3 * (b - a) - c;
      const e: number = 1 - c - d;
      return (3 * e * s + 2 * d) * s + c;
    }

    let s: number = x;
    for (let i: number = 0; i < 8; ++i) {
      const dx: number = bez(x1, x2, s) - x;
      if (Math.abs(dx) < 1e-5) break;
      const slope: number = dbez(x1, x2, s);
      if (Math.abs(slope) < 1e-6) break;
      s -= dx / slope;
    }
    s = Math.min(1, Math.max(0, s));
    // Newton stalls where x'(s) ≈ 0 (a legal steep curve like [1,0,0,1]); when
    // the residual shows it did not converge, bisect on [0,1]: x(0)=0 and
    // x(1)=1, so a root exists, and CSS-legal control x's keep x(s) monotone.
    if (Math.abs(bez(x1, x2, s) - x) >= 1e-5) {
      // The bracket is closed to the width 32 bisections leave
      // (`bracketedCrossing`: false position on the cubic, then bisection for
      // whatever width that leaves), and its middle taken as before.
      const closed: ICubicBezierEasingClosed =
        AutoMovieEngineMath.bracketedCrossing({
          f: (at: number): number => bez(x1, x2, at) - x,
          past: (excess: number): boolean => excess >= 0,
          low: 0,
          high: 1,
          tolerance: 2 ** -BEZIER_HALVINGS,
        });
      s = (closed.low + closed.high) / 2;
    }
    return bez(y1, y2, s);
  }

  /**
   * The minimum-jerk normalized profile and its first two derivatives: the
   * share of a point-to-point movement completed at normalized time `u`.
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
   * @param u Normalized time; outside [0, 1] the profile holds an end.
   * @returns The share `s`, its rate `ds` and its acceleration `dds`.
   */
  export function minimumJerk(u: number): IAutoMovieMinimumJerk.IProfile {
    return evaluateMinimumJerk(u, "profile") as IAutoMovieMinimumJerk.IProfile;
  }

  /**
   * The same normalized displacement fraction s, without derivative work or a
   * profile record. A time outside [0,1] holds the corresponding endpoint.
   */
  export function minimumJerkShare(u: number): number {
    return evaluateMinimumJerk(u, "share") as number;
  }

  /**
   * The minimum-jerk share's quadratic factor `10 - 15 u + 6 u^2`, so that
   * `s(u) = u^3 (10 - 15 u + 6 u^2)`.
   *
   * A caller that keeps the cube separate, as scale-aware or logarithmic
   * arithmetic does for tiny phases, reads the same polynomial as the share
   * without underflowing it. The factor falls from 10 at zero to 1 at one.
   *
   * @param phase Normalized time, inside [0, 1] for a point on the profile.
   * @returns The factor, between 1 and 10 on [0, 1].
   */
  export function minimumJerkRemainder(phase: number): number {
    return 10 - 15 * phase + 6 * phase * phase;
  }

  /**
   * The first derivative ds with respect to normalized time, without the
   * displacement, second derivative or profile record. Times outside [0,1]
   * return literal zero.
   */
  export function minimumJerkRate(u: number): number {
    return evaluateMinimumJerk(u, "rate") as number;
  }

  /**
   * The normalized time at which the profile has covered a share of its travel,
   * the inverse of `share`: 0 for a share of none or less, 1 for the whole
   * travel or more, and otherwise the time `share` reaches it at, by bisection
   * to 2^-48 of the unit, since the quintic is strictly increasing on [0, 1]
   * and has no closed-form inverse.
   */
  export function minimumJerkTime(travel: number): number {
    if (travel <= 0) return 0;
    if (travel >= 1) return 1;
    let low: number = 0;
    let high: number = 1;
    let u: number = travel;
    for (let i: number = 0; i < 64; ++i) {
      const miss: number =
        AutoMovieEngineMotionSampling.minimumJerkShare(u) - travel;
      if (miss === 0) return u;
      if (miss < 0) low = u;
      else high = u;
      const slope: number = AutoMovieEngineMotionSampling.minimumJerkRate(u);
      let next: number = slope > 0 ? u - miss / slope : NaN;
      if (!(next > low && next < high)) next = (low + high) / 2;
      if (Math.abs(next - u) <= 2 ** -48 || high - low <= 2 ** -48) return next;
      u = next;
    }
    return u;
  }

  /**
   * Evaluate a normalized easing curve: maps a linear progress `t` in `[0, 1]`
   * between two keyframes to an eased progress in `[0, 1]`.
   *
   * Covers the named {@link AutoMovieEasing} curves. `cubicBezier` is handled
   * separately by {@link cubicBezierEasing} since it needs the keyframe's
   * control points; passing `"cubicBezier"` here falls back to linear.
   */
  export function ease(curve: AutoMovieEasing, t: number): number {
    const x: number = Math.min(1, Math.max(0, t));
    switch (curve) {
      case "linear":
        return x;
      case "easeIn":
        return x * x;
      case "easeOut":
        return 1 - (1 - x) * (1 - x);
      case "easeInOut":
        return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
      case "step":
        return x < 1 ? 0 : 1;
      case "cubicBezier":
        return x; // needs control points (see cubicBezierEasing)
    }
    throw new Error(`unknown easing curve "${String(curve)}"`);
  }

  /**
   * The decaying offset of one channel after a transition, by inertialization.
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
   * @param elapsed Seconds since the cut.
   * @param through Whether an offset heading to zero faster than the decay
   *   absorbs passes through it, bounded as above, instead of stopping short.
   * @returns The offset, its velocity and the decay time used.
   */
  export function inertializeOffset(
    x0: number,
    v0: number,
    duration: number,
    elapsed: number,
    through?: boolean,
  ): IAutoMovieInertializeOffset.IState {
    if (duration <= 0)
      throw new Error("Inertialization needs a positive duration");
    const t1: number =
      !through && x0 * v0 < 0 ? Math.min(duration, (-5 * x0) / v0) : duration;
    if (elapsed >= t1 || t1 <= 0)
      return { value: 0, velocity: 0, duration: Math.max(t1, 0) };
    const t: number = Math.max(0, elapsed);
    const s: number = t1 - t;
    const t14: number = t1 * t1 * t1 * t1;
    const b: number = (5 * x0 + v0 * t1) / t14;
    const c: number = -(4 * x0 + v0 * t1) / (t14 * t1);
    const s3: number = s * s * s;
    return {
      value: s3 * s * (b + c * s),
      velocity: -(4 * s3 * (b + c * s) + s3 * s * c),
      duration: t1,
    };
  }

  /**
   * Prepare a rigid frame to carry its motion into a new path at a cut.
   *
   * Capture the source's offset from the target and one-sided velocity
   * differences, then decay them by {@link inertializeOffset}. This is the rigid
   * counterpart of {@link inertializePose} when no clinical angles need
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
  ): (elapsed: number, frame: IAutoMovieTransform) => IAutoMovieTransform {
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
      elapsed: number,
      rotation: IAutoMovieQuaternion,
    ) => IAutoMovieQuaternion =
      AutoMovieEngineMotionSampling.prepareInertialRotation(
        [earlier.rotation, from.rotation],
        [to.rotation, later.rotation],
        step,
        duration,
        through,
      );
    return (
      elapsed: number,
      frame: IAutoMovieTransform,
    ): IAutoMovieTransform => ({
      translation: AutoMovieEngineVector3.add(
        frame.translation,
        prepareTransformDecay(x, v, duration, elapsed, through),
      ),
      rotation: rotation(elapsed, frame.rotation),
      scale: { ...frame.scale },
    });
  }

  /**
   * Prepare the angular carry into a new rotation without moving its origin.
   *
   * Read both motions in the same world or parent-local frame. The shorter
   * rotation-vector offset and one-sided rate difference decay on
   * {@link inertializeOffset}. The normalized result applies the offset before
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
  ): (elapsed: number, rotation: IAutoMovieQuaternion) => IAutoMovieQuaternion {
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
    return (
      elapsed: number,
      rotation: IAutoMovieQuaternion,
    ): IAutoMovieQuaternion => {
      const turn: IAutoMovieVector3 = prepareTransformDecay(
        x,
        v,
        duration,
        elapsed,
        through,
      );
      const angle: number = AutoMovieEngineVector3.length(turn);
      const offset: IAutoMovieQuaternion =
        angle < 1e-12
          ? AutoMovieEngineQuaternion.identity()
          : AutoMovieEngineQuaternion.fromAxisAngle(
              AutoMovieEngineVector3.scale(turn, 1 / angle),
              (angle * 180) / Math.PI,
            );
      return AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(offset, rotation),
      );
    };
  }

  /**
   * Inertialize a transition between two poses: the target motion plays from
   * the cut, and the source's offset from it decays to zero.
   *
   * At the cut the displayed pose was the source; from then on it is the target
   * plus an offset. Every rotation's offset `q_s q_t^-1` (each joint's
   * articulation and the root's rotation) decays as its rotation vector, per
   * axis, with the angular velocity offset, by {@link inertializeOffset} (Bollo,
   * GDC 2018), and is applied before the target rotation; the root translation
   * decays per axis the same way. Each is therefore continuous in value and
   * velocity at the cut, reaches the target exactly at its own clamped decay
   * time and never overshoots it.
   *
   * A ball joint is blended as a rotation, never per clinical angle: its
   * `[flexion, abduction, twist]` is an Euler chart, and at the chart's gimbal
   * nearly equal rotations have far apart triples, whose per-angle blend swings
   * the bone through poses neither side holds. The blended rotation is lowered
   * to angles through the rig
   * ({@link AutoMovieEngineKinematics.poseJointCodec}), in the chart its range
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
   *   decay absorbs passes through it and returns, as `inertializeOffset`
   *   bounds, instead of stopping short of it within milliseconds: the "never
   *   overshoots" above is then given up for a bounded acceleration at the
   *   cut.
   * @param rig The rig the joints' angles are read through, the one both
   *   states' `spins` were sampled with; the default basis with rest-relative
   *   angles when omitted.
   * @param prepared Optional same-rig codec or lazy getter shared with the
   *   actual source/target rate sampling; the concrete codec retains the
   *   existing offset lifetime.
   * @returns The displayed pose for an elapsed time and the target pose at it.
   */
  export function inertializePose(
    source: IAutoMoviePoseState,
    target: IAutoMoviePoseState,
    duration: number,
    through: boolean = false,
    rig?: IAutoMoviePoseRig,
    prepared?:
      | IAutoMoviePoseJointCodec.ICodec
      | (() => IAutoMoviePoseJointCodec.ICodec),
  ): (elapsed: number, pose: IAutoMoviePose) => IAutoMoviePose {
    const codec: IAutoMoviePoseJointCodec.ICodec =
      prepared === undefined
        ? poseJointCodecImplementation.create(rig)
        : typeof prepared === "function"
          ? prepared()
          : prepared;
    const zero: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

    const still: [number, number, number] = [0, 0, 0];
    const offsets: (IInertializePoseOffsetsEntry | undefined)[] = [];
    // Angle offsets and their rates, for the joints that are not ball joints.
    const hinged: (IInertializePoseHingedEntry | undefined)[] = [];
    const turned: AutoMovieHumanoidBone[] = [];
    const bent: AutoMovieHumanoidBone[] = [];
    for (const bone of articulatedBones([
      ...source.pose.joints,
      ...target.pose.joints,
    ])) {
      const index: number = AutoMovieEngineBoneIndex[bone];
      const s: [number, number, number] = jointAngles(source.pose, bone);
      const t: [number, number, number] = jointAngles(target.pose, bone);
      if (!codec.ball(bone)) {
        const rs: [number, number, number] =
          source.velocity.joints[index] ?? still;
        const rt: [number, number, number] =
          target.velocity.joints[index] ?? still;
        const x: [number, number, number] = [
          s[0] - t[0],
          s[1] - t[1],
          s[2] - t[2],
        ];
        const v: [number, number, number] = [
          rs[0] - rt[0],
          rs[1] - rt[1],
          rs[2] - rt[2],
        ];
        if (
          x[0] !== 0 ||
          x[1] !== 0 ||
          x[2] !== 0 ||
          v[0] !== 0 ||
          v[1] !== 0 ||
          v[2] !== 0
        ) {
          hinged[index] = { x, v };
          bent.push(bone);
        }
        continue;
      }
      const vs: IAutoMovieVector3 = source.velocity.spins[index] ?? zero;
      const vt: IAutoMovieVector3 = target.velocity.spins[index] ?? zero;
      const same: boolean = s[0] === t[0] && s[1] === t[1] && s[2] === t[2];
      const x: IAutoMovieVector3 = same
        ? zero
        : AutoMovieEngineMotionSampling.samplePoseVelocityRotationVector(
            AutoMovieEngineQuaternion.multiply(
              codec.rotation(bone, s),
              AutoMovieEngineQuaternion.inverse(codec.rotation(bone, t)),
            ),
          );
      const v: IAutoMovieVector3 = {
        x: vs.x - vt.x,
        y: vs.y - vt.y,
        z: vs.z - vt.z,
      };
      if (same && v.x === 0 && v.y === 0 && v.z === 0) continue;
      offsets[index] = { x, v };
      turned.push(bone);
    }
    const eased: AutoMovieHumanoidBone[] = [...turned, ...bent];
    const st: IAutoMovieVector3 = source.pose.root?.translation ?? zero;
    const tt: IAutoMovieVector3 = target.pose.root?.translation ?? zero;
    const sr: IAutoMovieQuaternion =
      source.pose.root?.rotation ?? AutoMovieEngineQuaternion.identity();
    const tr: IAutoMovieQuaternion =
      target.pose.root?.rotation ?? AutoMovieEngineQuaternion.identity();
    const rotation0: IAutoMovieVector3 =
      AutoMovieEngineMotionSampling.samplePoseVelocityRotationVector(
        AutoMovieEngineQuaternion.multiply(
          sr,
          AutoMovieEngineQuaternion.inverse(tr),
        ),
      );
    const spin0: IAutoMovieVector3 = {
      x: source.velocity.angular.x - target.velocity.angular.x,
      y: source.velocity.angular.y - target.velocity.angular.y,
      z: source.velocity.angular.z - target.velocity.angular.z,
    };
    return (elapsed: number, pose: IAutoMoviePose): IAutoMoviePose => {
      const joints: IAutoMovieJointPose[] = [];
      const present: AutoMovieHumanoidBone[] = articulatedBones(pose.joints);
      for (const bone of [
        ...present,
        ...eased.filter((bone): boolean => !present.includes(bone)),
      ]) {
        const index: number = AutoMovieEngineBoneIndex[bone];
        const base: [number, number, number] = jointAngles(pose, bone);
        const h:
          | { x: [number, number, number]; v: [number, number, number] }
          | undefined = hinged[index];
        if (h !== undefined) {
          joints.push({
            bone,
            flexion: hingedAngle(
              base[0],
              h.x[0],
              h.v[0],
              duration,
              elapsed,
              through,
            ),
            abduction: hingedAngle(
              base[1],
              h.x[1],
              h.v[1],
              duration,
              elapsed,
              through,
            ),
            twist: hingedAngle(
              base[2],
              h.x[2],
              h.v[2],
              duration,
              elapsed,
              through,
            ),
          });
          continue;
        }
        const o: { x: IAutoMovieVector3; v: IAutoMovieVector3 } | undefined =
          offsets[index];
        const offset: IAutoMovieQuaternion | null =
          o === undefined
            ? null
            : decayedOffset(o.x, o.v, duration, elapsed, through);
        const shown: [number, number, number] =
          offset === null
            ? base
            : codec.angles(
                bone,
                AutoMovieEngineQuaternion.normalize(
                  AutoMovieEngineQuaternion.multiply(
                    offset,
                    codec.rotation(bone, base),
                  ),
                ),
              );
        joints.push({
          bone,
          flexion: shown[0],
          abduction: shown[1],
          twist: shown[2],
        });
      }
      const t: IAutoMovieVector3 = pose.root?.translation ?? zero;
      const r: IAutoMovieQuaternion =
        pose.root?.rotation ?? AutoMovieEngineQuaternion.identity();
      const translation: IAutoMovieVector3 = { ...t };
      for (const k of VECTOR_AXES)
        translation[k] += AutoMovieEngineMotionSampling.inertializeOffset(
          st[k] - tt[k],
          source.velocity.linear[k] - target.velocity.linear[k],
          duration,
          elapsed,
          through,
        ).value;
      const offset: IAutoMovieQuaternion =
        decayedOffset(rotation0, spin0, duration, elapsed, through) ??
        AutoMovieEngineQuaternion.identity();
      return {
        skeleton: pose.skeleton,
        root: {
          translation,
          rotation: AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(offset, r),
          ),
          scale: pose.root?.scale ?? { x: 1, y: 1, z: 1 },
        },
        joints,
      };
    };
  }

  /**
   * Return the endpoint-inclusive seconds grid from zero to duration at a
   * positive Hz rate. The window sampler owns grid arithmetic and duplicate-end
   * removal; zero duration returns one instant.
   */
  export function sampleTimes(duration: number, sampleRate: number): number[] {
    return AutoMovieEngineMotionSampling.windowSampleTimes(0, duration, sampleRate);
  }

  /**
   * The smaller of two values with the corner where they cross rounded off, so
   * a quantity that follows whichever of two curves is lower changes over from
   * one to the other with a continuous rate.
   *
   * It is the quadratic polynomial smooth minimum: with `h = max(width - |a -
   * b|, 0) / width`, the result is `min(a, b) - h² width / 4`. It equals the
   * plain minimum wherever the two values differ by `width` or more, never
   * exceeds it, and falls below it by at most a quarter of the width, where the
   * two are equal. Its first derivative in either argument is continuous. The
   * larger of two values is the same rule negated: `-smoothMinimum(-a, -b,
   * width)`, which never falls below the plain maximum.
   *
   * @param a The first value.
   * @param b The second value.
   * @param width The difference under which the two blend, in their unit;
   *   positive.
   * @returns The rounded minimum.
   * @throws If the width is not positive.
   */
  export function smoothMinimum(a: number, b: number, width: number): number {
    if (width <= 0) throw new Error("A smooth minimum needs a positive width");
    const h: number = Math.max(width - Math.abs(a - b), 0) / width;
    return Math.min(a, b) - (h * h * width) / 4;
  }

  /**
   * Sample a finite ordered seconds window at a finite positive Hz rate,
   * retaining both endpoints and coalescing instants that round together. A
   * zero-width window returns one instant; the caller owns the new array.
   */
  export function windowSampleTimes(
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
      const time: number =
        offset < Infinity
          ? start + offset
          : (start * 0.5 + (index * 0.5) / sampleRate) * 2;
      if (time >= end) break;
      if (time > prior) {
        times.push(time);
        prior = time;
      }
    }
    times.push(end);
    return times;
  }

  /**
   * Blend a nonempty list of admitted same-skeleton clinical poses by positive
   * weights per non-null axis. Bone order follows first appearance; root is the
   * last owning layer's value, else the last non-null root. The result does not
   * clamp ROM.
   */
  export function blendPoses(layers: IAutoMoviePoseLayer[]): IAutoMoviePose {
    if (layers.length === 0) throw new Error("blend poses must not be empty");

    const acc: (IAxisAccumulator | undefined)[] = [];
    const order: AutoMovieHumanoidBone[] = [];
    for (const layer of layers)
      for (const joint of layer.pose.joints) {
        const index: number = AutoMovieEngineBoneIndex[joint.bone];
        let entry: IAxisAccumulator | undefined = acc[index];
        if (entry === undefined) {
          entry = { weight: [0, 0, 0], weighted: [0, 0, 0] };
          acc[index] = entry;
          order.push(joint.bone);
        }
        JOINT_AXES.forEach(
          (axis: "flexion" | "abduction" | "twist", i: number): void => {
            const value: number | null = joint[axis];
            if (value !== null) {
              entry!.weight[i] += layer.weight;
              entry!.weighted[i] += layer.weight * value;
            }
          },
        );
      }

    const joints: IAutoMovieJointPose[] = order.map(
      (
        bone: AutoMovieHumanoidBone,
      ): {
        bone: AutoMovieHumanoidBone;
        flexion: number | null;
        abduction: number | null;
        twist: number | null;
      } => {
        const entry: IAxisAccumulator = acc[AutoMovieEngineBoneIndex[bone]]!;
        function axisValue(i: number): number | null {
          return entry.weight[i] > 0
            ? entry.weighted[i] / entry.weight[i]
            : null;
        }
        return {
          bone,
          flexion: axisValue(0),
          abduction: axisValue(1),
          twist: axisValue(2),
        };
      },
    );

    let root: IAutoMovieTransform | null = layers[0]!.pose.root;
    const owning: IAutoMoviePoseLayer[] = layers.filter(
      (layer: IAutoMoviePoseLayer): boolean => layer.ownsRoot === true,
    );
    if (owning.length > 0) root = owning[owning.length - 1]!.pose.root;
    else
      for (const layer of layers)
        if (layer.pose.root !== null) root = layer.pose.root;

    return { skeleton: layers[0]!.pose.skeleton, root, joints };
  }

  /**
   * Union a nonempty list of admitted same-skeleton poses by bone with later
   * joints winning. Bone order follows first appearance, root is the last
   * non-null value, and the first pose supplies skeleton identity. Returned
   * joint/root objects are borrowed.
   */
  export function mergePoses(poses: IAutoMoviePose[]): IAutoMoviePose {
    if (poses.length === 0) throw new Error("merge poses must not be empty");

    const joints: IAutoMovieJointPose[] = [];
    let root: IAutoMovieTransform | null = poses[0]!.root;
    for (const pose of poses) {
      if (pose.root !== null) root = pose.root;
      for (const joint of pose.joints) {
        const at: number = joints.findIndex(
          (earlier: IAutoMovieJointPose): boolean =>
            earlier.bone === joint.bone,
        );
        if (at < 0) joints.push(joint);
        else joints[at] = joint;
      }
    }
    return {
      skeleton: poses[0]!.skeleton,
      root,
      joints,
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
   * Where the incoming rate is known use `inertializePose`. Apply plants and
   * grips after it. No refusal.
   *
   * Skill and seed change nothing here.
   *
   * Follows Holden 2023, "Dead Blending".
   *
   * @param props The outgoing state, the fade and the halflife.
   * @returns The pose for the seconds since the cut and the incoming pose then.
   * @todo Not implemented: the call throws until its body lands.
   */
  export function prepareDeadBlend(
    props: IDeadBlend,
  ): (elapsed: number, pose: IAutoMoviePose) => IAutoMoviePose {
    return pendingKernel("AutoMovieEngineMotionSampling.prepareDeadBlend", [
      props,
    ]);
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
   * @todo Not implemented: the call throws until its body lands.
   */
  export function prepareDeadTransform(
    props: IDeadTransform,
  ): (
    elapsed: number,
    frame: IAutoMovieRigidTransform,
  ) => IAutoMovieRigidTransform {
    return pendingKernel("AutoMovieEngineMotionSampling.prepareDeadTransform", [
      props,
    ]);
  }
}

/*
 * Read a current articulation/root's rotation vector from the same inverse
 * origin.
 */
function spinFrom(
  rotation: IAutoMovieQuaternion,
  from: IAutoMovieQuaternion,
): IAutoMovieVector3 {
  return AutoMovieEngineMotionSampling.samplePoseVelocityRotationVector(
    AutoMovieEngineQuaternion.multiply(rotation, from),
  );
}

const IDENTITY_TRANSFORM: IAutoMovieTransform =
  AutoMovieEngineTransform.identity();

/*
 * Select the clamped or wrapped key or eased segment for the requested
 * projection.
 */
function readMotionAt<T>(
  motion: IAutoMovieMotion,
  seconds: number,
  endpoint: (motion: IAutoMovieMotion, key: IAutoMovieKeyframe) => T,
  interior: (
    motion: IAutoMovieMotion,
    lo: IAutoMovieKeyframe,
    hi: IAutoMovieKeyframe,
    t: number,
  ) => T,
): T {
  const frames: IAutoMovieKeyframe[] = motion.keyframes;
  if (frames.length === 0)
    throw new Error(`motion "${motion.id}" must have keyframes to sample`);

  const time: number = normalizeClipTime(seconds, motion.duration, motion.loop);

  if (time <= frames[0]!.time) return endpoint(motion, frames[0]!);
  const last: IAutoMovieKeyframe = frames[frames.length - 1]!;
  if (time >= last.time) return endpoint(motion, last);

  // Precondition: the clip has strictly increasing keyframe times (the contract
  // validateMotion enforces), so the binary search lands on a segment with a
  // positive span, and its tie rule matches the old linear scan exactly.
  const loIdx: number = AutoMovieEngineKeyframeSearch.segment(
    frames.length,
    (i: number): number => frames[i]!.time,
    time,
    "previous",
  );
  const lo: IAutoMovieKeyframe = frames[loIdx]!;
  const hi: IAutoMovieKeyframe = frames[loIdx + 1]!;
  const span: number = hi.time - lo.time;
  const linearT: number = (time - lo.time) / span;
  const t: number =
    lo.easing === "cubicBezier" && lo.bezier !== null
      ? AutoMovieEngineMotionSampling.cubicBezierEasing(lo.bezier, linearT)
      : AutoMovieEngineMotionSampling.ease(lo.easing, linearT);

  return interior(motion, lo, hi, t);
}

function poseAtKey(
  motion: IAutoMovieMotion,
  key: IAutoMovieKeyframe,
): IAutoMoviePose {
  return { ...key.pose, skeleton: motion.skeleton };
}

function poseBetween(
  motion: IAutoMovieMotion,
  lo: IAutoMovieKeyframe,
  hi: IAutoMovieKeyframe,
  t: number,
): IAutoMoviePose {
  return interpolatePose(motion.skeleton, lo.pose, hi.pose, t);
}

function rootAtKey(
  _motion: IAutoMovieMotion,
  key: IAutoMovieKeyframe,
): IAutoMovieTransform | null {
  return key.pose.root;
}

function rootBetween(
  _motion: IAutoMovieMotion,
  lo: IAutoMovieKeyframe,
  hi: IAutoMovieKeyframe,
  t: number,
): IAutoMovieTransform | null {
  return lerpTransform(lo.pose.root, hi.pose.root, t);
}

function interpolateKeys(
  motion: IAutoMovieMotion,
  lo: IAutoMovieKeyframe,
  hi: IAutoMovieKeyframe,
  t: number,
): IAutoMovieMotionSample {
  return {
    pose: poseBetween(motion, lo, hi, t),
    expression: interpolateExpression(lo.expression, hi.expression, t),
  };
}

function motionSample(
  motion: IAutoMovieMotion,
  frame: IAutoMovieKeyframe,
): IAutoMovieMotionSample {
  return {
    pose: poseAtKey(motion, frame),
    expression: frame.expression,
  };
}

function interpolatePose(
  skeleton: string,
  a: IAutoMoviePose,
  b: IAutoMoviePose,
  t: number,
): IAutoMoviePose {

  const joints: IAutoMovieJointPose[] = [];
  for (const bone of articulatedBones([...a.joints, ...b.joints])) {
    const ja: IAutoMovieJointPose | undefined = lastJoint(a, bone);
    const jb: IAutoMovieJointPose | undefined = lastJoint(b, bone);
    joints.push({
      bone,
      flexion: lerpAxis(ja?.flexion ?? null, jb?.flexion ?? null, t),
      abduction: lerpAxis(ja?.abduction ?? null, jb?.abduction ?? null, t),
      twist: lerpAxis(ja?.twist ?? null, jb?.twist ?? null, t),
    });
  }

  return {
    skeleton,
    root: lerpTransform(a.root, b.root, t),
    joints,
  };
}

/*
 * Interpolate one axis; `null` is treated as 0 but preserved when both sides
 * are null.
 */
function lerpAxis(
  a: number | null,
  b: number | null,
  t: number,
): number | null {
  if (a === null && b === null) return null;
  return (a ?? 0) + ((b ?? 0) - (a ?? 0)) * t;
}

function lerpTransform(
  a: IAutoMovieTransform | null,
  b: IAutoMovieTransform | null,
  t: number,
): IAutoMovieTransform | null {
  if (a === null && b === null) return null;
  const ta: IAutoMovieTransform = a ?? IDENTITY_TRANSFORM;
  const tb: IAutoMovieTransform = b ?? IDENTITY_TRANSFORM;
  return {
    translation: AutoMovieEngineVector3.lerp(ta.translation, tb.translation, t),
    rotation: AutoMovieEngineQuaternion.slerp(ta.rotation, tb.rotation, t),
    scale: AutoMovieEngineVector3.lerp(ta.scale, tb.scale, t),
  };
}

function interpolateExpression(
  a: IAutoMovieExpression | null,
  b: IAutoMovieExpression | null,
  t: number,
): IAutoMovieExpression | null {
  // `null` is the NEUTRAL side (intensity 0 of the authored preset), blended
  // toward like a resting joint axis (`lerpAxis` null → 0) or a resting
  // transform (`lerpTransform` null → identity), the same "unauthored side"
  // convention this file uses everywhere else. An expression authored only at
  // the far keyframe therefore RAMPS in from neutral instead of popping to full
  // at the segment start, and one authored only at the near keyframe fades out
  // to neutral (#1245-round-2 R2-8). Only when neither side is authored is there
  // no expression to sample.
  if (a === null && b === null) return null;
  const ea: IAutoMovieExpression = a ?? neutralExpression(b!.preset);
  const eb: IAutoMovieExpression = b ?? neutralExpression(a!.preset);
  // Same preset → blend smoothly; differing presets → switch at the midpoint.
  if (ea.preset !== eb.preset) return t < 0.5 ? ea : eb;
  return {
    preset: ea.preset,
    intensity: ea.intensity + (eb.intensity - ea.intensity) * t,
    blendshapes: blendChannels(ea, eb, t),
  };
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

function blendChannels(
  a: IAutoMovieExpression,
  b: IAutoMovieExpression,
  t: number,
): IAutoMovieBlendshapeChannel[] | null {
  if (a.blendshapes === null && b.blendshapes === null) return null;
  const blended: IAutoMovieBlendshapeChannel[] = [];
  function blendedChannel(
    channel: AutoMovieArkitChannel,
  ): IAutoMovieBlendshapeChannel {
    const known: IAutoMovieBlendshapeChannel | undefined = blended.find(
      (candidate): boolean => candidate.channel === channel,
    );
    if (known !== undefined) return known;
    const added: IAutoMovieBlendshapeChannel = { channel, weight: 0 };
    blended.push(added);
    return added;
  }
  for (const c of a.blendshapes ?? [])
    blendedChannel(c.channel).weight = c.weight * (1 - t);
  for (const c of b.blendshapes ?? [])
    blendedChannel(c.channel).weight += c.weight * t;
  return blended;
}

/*
 * The bones the records articulate, in the order they first appear.
 */
function articulatedBones(
  joints: readonly IAutoMovieJointPose[],
): AutoMovieHumanoidBone[] {
  const bones: AutoMovieHumanoidBone[] = [];
  for (const { bone } of joints) if (!bones.includes(bone)) bones.push(bone);
  return bones;
}

/*
 * A pose's last record of a bone.
 */
function lastJoint(
  pose: IAutoMoviePose,
  bone: AutoMovieHumanoidBone,
): IAutoMovieJointPose | undefined {
  return pose.joints
    .filter((joint: IAutoMovieJointPose): boolean => joint.bone === bone)
    .at(-1);
}

/*
 * A bone's clinical angles in a pose, zero where the pose leaves one out.
 */
function jointAngles(
  pose: IAutoMoviePose,
  bone: AutoMovieHumanoidBone,
): [number, number, number] {
  const joint: IAutoMovieJointPose | undefined = lastJoint(pose, bone);
  return [joint?.flexion ?? 0, joint?.abduction ?? 0, joint?.twist ?? 0];
}

/*
 * The bisections whose final bracket width the fallback closes to.
 */
const BEZIER_HALVINGS: number = 32;

interface ICubicBezierEasingClosed {
  low: number;
  high: number;
}

/*
 * Actual output demands selected only by this module's public reads.
 */
type MinimumJerkDemand = "profile" | "share" | "rate";

type MinimumJerkReading = IAutoMovieMinimumJerk.IProfile | number;

/*
 * One admission/clipping/polynomial owner, evaluating only demanded fields.
 */
function evaluateMinimumJerk(
  u: number,
  demand: MinimumJerkDemand,
): MinimumJerkReading {
  if (u <= 0) return demand === "profile" ? { s: 0, ds: 0, dds: 0 } : 0;
  if (u >= 1)
    return demand === "profile"
      ? { s: 1, ds: 0, dds: 0 }
      : demand === "share"
        ? 1
        : 0;
  const reflected: boolean = demand !== "rate" && u > 0.5;
  const t: number = reflected ? 1 - u : u;
  const t2: number = t * t;
  if (demand === "rate") return 30 * t2 * (1 - 2 * u + t2);
  const firstHalf: number = t2 * t * (10 - 15 * t + 6 * t2);
  const s: number = reflected ? 1 - firstHalf : firstHalf;
  if (demand === "share") return s;
  const u2: number = reflected ? u * u : t2;
  return {
    s,
    ds: 30 * u2 * (1 - 2 * u + u2),
    dds: 60 * u * (1 - 3 * u + 2 * u2),
  };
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

function prepareTransformDecay(
  x: IAutoMovieVector3,
  v: IAutoMovieVector3,
  duration: number,
  elapsed: number,
  through: boolean,
): IAutoMovieVector3 {
  return {
    x: AutoMovieEngineMotionSampling.inertializeOffset(
      x.x,
      v.x,
      duration,
      elapsed,
      through,
    ).value,
    y: AutoMovieEngineMotionSampling.inertializeOffset(
      x.y,
      v.y,
      duration,
      elapsed,
      through,
    ).value,
    z: AutoMovieEngineMotionSampling.inertializeOffset(
      x.z,
      v.z,
      duration,
      elapsed,
      through,
    ).value,
  };
}

/*
 * World/rotation-vector components in their existing decay evaluation order.
 */
const VECTOR_AXES: readonly ["x", "y", "z"] = ["x", "y", "z"];

/*
 * Apply the same scalar hinge offset without creating a per-joint angle
 * closure.
 */
function hingedAngle(
  base: number,
  x: number,
  v: number,
  duration: number,
  elapsed: number,
  through: boolean,
): number {
  return (
    base +
    AutoMovieEngineMotionSampling.inertializeOffset(
      x,
      v,
      duration,
      elapsed,
      through,
    ).value
  );
}

/*
 * The same decayed rotation-vector exponential, including the original
 * near-zero branch.
 */
function decayedOffset(
  x: IAutoMovieVector3,
  v: IAutoMovieVector3,
  duration: number,
  elapsed: number,
  through: boolean,
): IAutoMovieQuaternion | null {
  const turn: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const k of VECTOR_AXES)
    turn[k] = AutoMovieEngineMotionSampling.inertializeOffset(
      x[k],
      v[k],
      duration,
      elapsed,
      through,
    ).value;
  const angle: number = Math.hypot(turn.x, turn.y, turn.z);
  return angle < 1e-12
    ? null
    : AutoMovieEngineQuaternion.fromAxisAngle(
        { x: turn.x / angle, y: turn.y / angle, z: turn.z / angle },
        (angle * 180) / Math.PI,
      );
}

interface IInertializePoseOffsetsEntry {
  x: IAutoMovieVector3;
  v: IAutoMovieVector3;
}

interface IInertializePoseHingedEntry {
  x: [number, number, number];
  v: [number, number, number];
}

const JOINT_AXES: readonly ["flexion", "abduction", "twist"] = [
  "flexion",
  "abduction",
  "twist",
] as const;

interface IAxisAccumulator {
  /*
   * Summed weight of the layers that set each axis (non-null).
   */
  weight: [number, number, number];
  /*
   * Summed weight×value of those layers.
   */
  weighted: [number, number, number];
}
