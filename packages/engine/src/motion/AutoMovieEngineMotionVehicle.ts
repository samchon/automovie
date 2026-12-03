import type {
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionVehicle,
} from "@automovie/interface";

import { AutoMovieEngineGravity } from "../physics/AutoMovieEngineGravity";
import type { IAutoMovieEngineRefusal } from "./IAutoMovieEngineRefusal";

/**
 * Vehicle kinematics in closed form: Ackermann steering, each wheel's path
 * rate, a two-wheeler's lean and fork steer, and a towed axle's tractrix.
 *
 * Every function reads the vehicle's frame, `+Z` forward, `+Y` up and `+X` to
 * the left, with curvatures in signed inverse metres, positive turning left,
 * and angles in degrees. None keeps state, so a law reads them at any second
 * in any order.
 */
export namespace AutoMovieEngineMotionVehicle {
  /**
   * Steer a four-wheeled vehicle's front wheels so its trajectory point follows a
   * path of the given curvature at low speed, with no tyre slip.
   *
   * Every wheel's axis passes through the turn centre, which lies on the rear
   * axle's line (the Ackermann condition; Rajamani, Vehicle Dynamics and
   * Control, 2006, §2.2). The trajectory point is `rear` metres ahead of the rear
   * axle, so the rear axle's centre turns on `R = sqrt(ρ² − rear²)` for the
   * trajectory radius `ρ`, the bicycle model's wheel turns `atan(L / R)` and the
   * inner and outer wheels turn `atan(L / (R ∓ w / 2))`. The angles are
   * formed from `κ` rather than `1 / κ`, so a straight gives exact zeros and a
   * gentle curve keeps its digits. Reversing along the same bend turns the
   * wheels the other way. A curve tight enough to put the inner wheel's axis
   * behind its kingpin turns it past 90°; a law refuses that against its
   * lock.
   *
   * @param props The wheelbase, track and trajectory point.
   * @returns A reader of the wheel angles and the rear axle's turning radius by
   *   the curvature and the direction, or of a refusal when the trajectory point
   *   turns on a radius shorter than its distance to the rear axle, which no
   *   turn centre on that axle can give.
   */
  export function prepareAckermann(
    props: Pick<
      IAutoMovieMotionVehicle.IAckermann,
      "wheelbase" | "track" | "rear"
    >,
  ): (
    path: Pick<IAutoMovieMotionVehicle.IAckermann, "curvature" | "reverse">,
  ) => IAutoMovieMotionVehicle.ISuccess | IAutoMovieMotionVehicle.IFailure {
    const { wheelbase, rear } = props;
    const halfTrack: number = props.track / 2;
    return ({
      curvature,
      reverse,
    }: Pick<
      IAutoMovieMotionVehicle.IAckermann,
      "curvature" | "reverse"
    >): IAutoMovieMotionVehicle.ISuccess | IAutoMovieMotionVehicle.IFailure => {
      const turn: number = reverse === true ? -curvature : curvature;
      const bend: number = Math.abs(turn);
      const offset: number = rear * bend;
      if (offset > 1)
        return {
          success: false,
          reason: shortRadiusReason(rear, bend),
        };
      // The rear axle's radius times |κ|, formed as a product of factors so it
      // keeps its digits near a straight.
      const adjacent: number = Math.sqrt((1 - offset) * (1 + offset));
      return {
        success: true,
        value: readAckermannSteer(wheelbase, halfTrack, turn, bend, adjacent),
      };
    };
  }

  /**
   * The ratio of a wheel's path length to the trajectory point's, on a curve: the
   * factor its spin and its tyre's distance take.
   *
   * Every point of the body turns about the same centre on the rear axle's
   * line, so path lengths are in the ratio of their distances to it. Both
   * distances are scaled by `|κ|`, which gives
   * `hypot(x κ − c, (z + rear) κ)` with `c = sqrt(1 − (rear κ)²)` and
   * reduces to 1 on a straight. The curve must be one `ackermann` admits.
   *
   * @param props The trajectory point and the wheel's contact.
   * @returns A reader of the wheel's path length per metre of the trajectory
   *   point's, by the point's curvature.
   */
  export function prepareRate({
    rear,
    position,
  }: Omit<IAutoMovieMotionVehicle.IWheel, "curvature">): (
    curvature: number,
  ) => number {
    const along: number = position.z + rear;
    return (curvature: number): number => {
      const offset: number = rear * curvature;
      const adjacent: number = Math.sqrt((1 - offset) * (1 + offset));
      return Math.hypot(position.x * curvature - adjacent, along * curvature);
    };
  }

  /**
   * A two-wheeler's lean in a steady turn: the angle at which gravity and the
   * turn's centripetal acceleration balance about the tyre contacts.
   *
   * A knife-edge tyre leans `φ₀ = atan(v² κ / g)` toward the turn's inside. A
   * real tyre's contact rolls out along its crown of radius `t`, so the body
   * must lean further, `φ = φ₀ + asin(t sin φ₀ / (h − t))` for a centre of
   * mass `h` above the ground (Cossalter, Motorcycle Dynamics, 2006, ch. 1).
   * `g` is the standard gravity.
   *
   * @param tyre The optional tyre profile.
   * @returns A reader of the lean, degrees, positive toward the left, by the
   *   speed and curvature.
   */
  export function prepareLean(
    tyre: IAutoMovieMotionVehicle.ITyre | undefined,
  ): (turn: Omit<IAutoMovieMotionVehicle.ILean, "tyre">) => number {
    const ideal = ({
      speed,
      curvature,
    }: Omit<IAutoMovieMotionVehicle.ILean, "tyre">): number =>
      Math.atan(
        (speed * speed * curvature) / AutoMovieEngineGravity.STANDARD,
      );
    if (tyre === undefined)
      return (turn: Omit<IAutoMovieMotionVehicle.ILean, "tyre">): number =>
        (ideal(turn) + 0) / DEGREE;
    const { crown }: IAutoMovieMotionVehicle.ITyre = tyre;
    const arm: number = tyre.height - crown;
    return (turn: Omit<IAutoMovieMotionVehicle.ILean, "tyre">): number => {
      const knife: number = ideal(turn);
      return (knife + Math.asin((crown * Math.sin(knife)) / arm)) / DEGREE;
    };
  }

  /**
   * The handlebar's steer angle that turns a two-wheeler on a path of the given
   * curvature, at its lean.
   *
   * The kinematic steer angle `Δ` on the ground plane follows the path,
   * `tan Δ = L κ`, as for a bicycle model with the trail neglected. The
   * steering head is tilted back by the caster `ε` and the machine leans by
   * `φ`, and the handlebar angle `δ` projects on the ground as
   * `tan Δ = tan δ cos ε / cos φ` (Cossalter, Motorcycle Dynamics, 2006,
   * ch. 1). So `δ = atan(L κ cos φ / cos ε)`: caster asks for more handlebar
   * and lean for less.
   *
   * @param props The wheelbase and caster.
   * @returns A reader of the handlebar's steer angle, degrees, positive turning
   *   left, by the curvature and optional lean.
   */
  export function prepareFork(
    props: Pick<IAutoMovieMotionVehicle.IFork, "wheelbase" | "caster">,
  ): (
    turn: Pick<IAutoMovieMotionVehicle.IFork, "curvature" | "lean">,
  ) => number {
    const { wheelbase } = props;
    const caster: number = Math.cos(props.caster * DEGREE);
    return ({
      curvature,
      lean,
    }: Pick<IAutoMovieMotionVehicle.IFork, "curvature" | "lean">): number =>
      Math.atan(
        (wheelbase * curvature * Math.cos((lean ?? 0) * DEGREE)) / caster,
      ) / DEGREE;
  }

  /**
   * A towed axle's hitch angle after its hitch has travelled along a straight
   * or an arc: the trailer's tractrix, exactly.
   *
   * A rigid drawbar of length `d` keeps the axle's velocity along it, so the
   * hitch angle `γ` (the hitch's direction of travel minus the drawbar's
   * heading) obeys `dγ/ds = κ − sin γ / d` over the hitch's path length `s`.
   * With `u = tan(γ/2)` this is a Riccati equation with constant
   * coefficients, solved in closed form for each case of `p = κ d`:
   *
   * - `|p| < 1`: γ settles on `γ* = asin p`, where the axle runs on the
   *   steady radius `sqrt(R² − d²)`. The Möbius coordinate
   *   `q = sin((γ − γ*)/2) / cos((γ + γ*)/2)` decays as `e^(−s cos γ* / d)`;
   *   on a straight that is the classic tractrix
   *   `tan(γ/2) = tan(γ₀/2) e^(−s/d)`. Backing up (`s < 0`) runs toward the
   *   jackknife `π − γ*`.
   * - `|p| = 1`: the two equilibria meet at `±90°` and `1 / (u − u*)` is
   *   linear in `s`.
   * - `|p| > 1`: the hitch turns tighter than the drawbar, no steady state
   *   exists and the trailer keeps wheeling round:
   *   `u = 1/p + sqrt(1 − 1/p²) tan φ` with `φ` linear in `s`.
   *
   * Each solution is unwrapped continuously through `γ = ±180°`, so the result
   * may leave `(−180°, 180°]`. A law chains legs by passing each leg's end
   * angle as the next leg's `angle`.
   *
   * @param props The drawbar, starting hitch angle and hitch path curvature.
   * @returns A reader of the hitch angle, degrees, by the distance.
   */
  export function prepareTow(
    props: Omit<IAutoMovieMotionVehicle.ITow, "distance">,
  ): (distance: number) => number {
    const { curvature, drawbar } = props;
    const start: number = props.angle * DEGREE;
    const swept: (s: number) => number = prepareSwept(
      curvature * drawbar,
      curvature,
      drawbar,
      start,
    );
    return (distance: number): number =>
      (start + 2 * swept(distance)) / DEGREE;
  }

  /** A tracked vehicle on a curve. */
  export interface ITracked {
    /** Between the belts' centrelines, metres, positive. */
    track: number;

    /** The path's curvature, one over metres, positive turning left. */
    curvature: number;

    /** Metres per second along the path, negative in reverse. */
    speed: number;

    /**
     * The turning speed, degrees per second, positive left, read when the
     * vehicle turns in place at no speed; 0 when absent.
     */
    yaw?: number;

    /** The share of each belt's travel lost to slip, 0 to under 1; 0 absent. */
    slip?: number;
  }

  /** A tracked vehicle's belt speeds. */
  export interface IBelts {
    /** The left belt over its wheels, metres per second, positive ahead. */
    left: number;

    /** The right belt, metres per second. */
    right: number;
  }

  /**
   * Reads the belt speeds that carry a tracked vehicle round a curve or turn it
   * in place.
   *
   * Turn each belt by `AutoMovieEngineMotionConveyor` at its speed's integral.
   * For wheels that steer use `ackermann`. No refusal.
   *
   * The hull turns at `ω = v κ`, or at `yaw` when `v` is 0, and each belt's
   * ground speed is `v ∓ ω track / 2`, left first: the ratio of left to right
   * track speeds that Jolt's differential holds, and `−1 : 1` turning in
   * place as its tank sample steers. A belt slipping by `slip` runs
   * `1 / (1 − slip)` faster than the ground it lays (Wong, Theory of Ground
   * Vehicles, 4th ed., 2008, §2.1).
   *
   * Skill and seed change nothing here.
   *
   * Follows JoltPhysics 7f019b7,
   * `Jolt/Physics/Vehicle/TrackedVehicleController.cpp`
   * (`SyncLeftRightTracks`) and `Samples/Tests/Vehicle/TankTest.cpp`, MIT.
   *
   * @param props The tracks and their slip.
   * @returns A reader of the belts' speeds by the curve and the speed, opposite
   *   when it turns in place.
   */
  export function prepareTracked(
    props: Pick<ITracked, "track" | "slip">,
  ): (path: Omit<ITracked, "track" | "slip">) => IBelts {
    const { track } = props;
    const scale: number = 1 / (1 - (props.slip ?? 0));
    return ({
      speed,
      curvature,
      yaw,
    }: Omit<ITracked, "track" | "slip">): IBelts => {
      const turning: number =
        speed === 0 ? (yaw ?? 0) * DEGREE : speed * curvature;
      const half: number = (turning * track) / 2;
      return { left: (speed - half) * scale, right: (speed + half) * scale };
    };
  }

  /** A four-wheeled vehicle whose tyres slide. */
  export interface ISlip extends IAutoMovieMotionVehicle.IAckermann {
    /** Metres per second along the path, positive. */
    speed: number;

    /** The path's acceleration along it, metres per second squared. */
    acceleration: number;

    /** From the front axle to the centre of mass, metres, positive. */
    front: number;

    /** The tyres' friction, dimensionless, positive. */
    friction: number;

    /** The slip angle a tyre's side force peaks at, degrees, positive. */
    peak: number;

    /** The body's angle from its path, degrees, positive nose left. */
    angle: number;

    /** Whether the rear wheels are locked by the handbrake. */
    handbrake: boolean;
  }

  /** A sliding vehicle's wheels. */
  export interface ISlipResult {
    /** The road wheels' steer, countersteered into the slide. */
    steer: IAutoMovieMotionVehicle.ISteer;

    /** Each axle's slip angle, degrees. */
    front: number;

    /** The rear axle's slip angle, degrees. */
    rear: number;

    /** The rear wheels' surface speed, metres per second; 0 when locked. */
    wheel: number;

    /** Whether the side force asked is within the tyres'. */
    held: boolean;
  }

  /** Why a slide is refused. */
  export type SlipRefusal = "radius" | "friction" | "angle";

  /**
   * Reads the steer and wheel speeds of a car drifting or skidding at a stated
   * angle to its path.
   *
   * Use it for a drift, a skid or a handbrake turn. An angle of 0 steers as
   * `ackermann` does.
   *
   * Skill and seed change nothing here.
   *
   * Follows JoltPhysics 7f019b7,
   * `Jolt/Physics/Vehicle/WheeledVehicleController.cpp`, MIT, and bullet3
   * d3afe76, `src/BulletDynamics/Vehicle/btRaycastVehicle.cpp`, zlib.
   *
   * @param vehicle The vehicle and its tyres.
   * @returns A reader of the wheels by the path, the speed and the angle, or a
   *   refusal: `radius` (axis `curvature`) as
   *   `ackermann` refuses: widen the bend; `friction` (axis `speed`) under the
   *   bend's demand: slow into `feasible`; `angle` (axis `angle`) the steer
   *   cannot hold: use one in `feasible`.
   */
  export function prepareSlip(
    vehicle: Pick<
      ISlip,
      "wheelbase" | "track" | "rear" | "front" | "friction" | "peak"
    >,
  ): (
    path: Omit<
      ISlip,
      "wheelbase" | "track" | "rear" | "front" | "friction" | "peak"
    >,
  ) =>
    | IAutoMovieMotionPreparationSuccess<ISlipResult>
    | IAutoMovieEngineRefusal<SlipRefusal> {
    const grip: number = vehicle.friction * AutoMovieEngineGravity.STANDARD;
    const halfTrack: number = vehicle.track / 2;
    const { wheelbase, rear, front, peak } = vehicle;
    const rearToMass: number = wheelbase - front;
    return (
      path: Omit<
        ISlip,
        "wheelbase" | "track" | "rear" | "front" | "friction" | "peak"
      >,
    ):
      | IAutoMovieMotionPreparationSuccess<ISlipResult>
      | IAutoMovieEngineRefusal<SlipRefusal> => {
      const { curvature, reverse } = path;
      const turn: number = reverse === true ? -curvature : curvature;
      const bend: number = Math.abs(turn);
      const offset: number = rear * bend;
      if (offset > 1)
        return {
          success: false,
          type: "radius",
          axis: "curvature",
          value: curvature,
          feasible: {
            type: "range",
            minimum: -1 / rear,
            maximum: 1 / rear,
            unit: "1/m",
          },
          fix: shortRadiusReason(rear, bend),
        };
      const longitudinal: number = Math.abs(path.acceleration);
      const lateral: number = path.speed * path.speed * bend;
      if (Math.hypot(longitudinal, lateral) > grip)
        return {
          success: false,
          type: "friction",
          axis: "speed",
          value: path.speed,
          feasible:
            longitudinal > grip
              ? null
              : {
                  type: "range",
                  minimum: 0,
                  maximum: Math.sqrt(
                    Math.sqrt((grip - longitudinal) * (grip + longitudinal)) /
                      bend,
                  ),
                  unit: "m/s",
                },
          fix:
            longitudinal > grip
              ? "reduce the longitudinal acceleration"
              : "lower the speed on the bend",
        };
      const forward: number = Math.sqrt((1 - offset) * (1 + offset));
      const side: number = rearToMass * turn;
      const angleDegrees: number = path.angle;
      if (angleDegrees !== 0) {
        const massHeading: number = Math.atan2(side, forward) / DEGREE;
        if (Math.abs(angleDegrees - massHeading) >= 90)
          return {
            success: false,
            type: "angle",
            axis: "angle",
            value: angleDegrees,
            feasible: {
              type: "range",
              minimum: massHeading - 90,
              maximum: massHeading + 90,
              unit: "deg",
            },
            fix: "keep the longitudinal component of the axle velocity positive",
          };
      }
      // Rotate the mass centre's velocity into the yawed chassis frame.
      // Rigid-body point velocities then give each axle's contact direction.
      const angle: number = angleDegrees * DEGREE;
      const cos: number = Math.cos(angle);
      const sin: number = Math.sin(angle);
      const z: number = forward * cos + side * sin;
      const x: number = side * cos - forward * sin;
      const rearSide: number = x - side;
      const rearSlip: number = Math.atan2(rearSide, z) / DEGREE;
      let steer: IAutoMovieMotionVehicle.ISteer;
      if (angleDegrees === 0)
        steer = readAckermannSteer(wheelbase, halfTrack, turn, bend, forward);
      else {
        const frontSide: number = x + front * turn;
        const half: number = halfTrack * turn;
        steer = {
          mean: Math.atan2(frontSide, z) / DEGREE,
          left: Math.atan2(frontSide, z - half) / DEGREE,
          right: Math.atan2(frontSide, z + half) / DEGREE,
          radius: turn === 0 ? Infinity : Math.hypot(z, rearSide) / bend,
        };
      }
      return {
        success: true,
        value: {
          steer,
          front: 0,
          rear: rearSlip,
          wheel: path.handbrake ? 0 : (reverse ? -1 : 1) * path.speed * z,
          held: Math.abs(rearSlip) <= peak && !(path.handbrake && lateral > 0),
        },
      };
    };
  }
}

/*
 * Radians per degree.
 */
const DEGREE: number = Math.PI / 180;

/** Read the wheel angles from a curve the rear axle can follow. */
function readAckermannSteer(
  wheelbase: number,
  halfTrack: number,
  turn: number,
  bend: number,
  adjacent: number,
): IAutoMovieMotionVehicle.ISteer {
  const opposite: number = wheelbase * bend;
  const half: number = halfTrack * bend;
  const sign: number = Math.sign(turn);
  const inner: number = Math.atan2(opposite, adjacent - half) / DEGREE;
  const outer: number = Math.atan2(opposite, adjacent + half) / DEGREE;
  return {
    left: sign * (turn > 0 ? inner : outer),
    right: sign * (turn > 0 ? outer : inner),
    mean: (sign * Math.atan2(opposite, adjacent)) / DEGREE,
    radius: adjacent / bend,
  };
}

/** Explain why the trajectory has no turn centre on the rear axle. */
function shortRadiusReason(rear: number, bend: number): string {
  return `the trajectory radius ${1 / bend} m is shorter than the ${rear} m from the trajectory point to the rear axle`;
}

/*
 * A reader of the change of γ/2 over a distance, by the case of `p = κ d`.
 */
function prepareSwept(
  p: number,
  curvature: number,
  drawbar: number,
  start: number,
): (s: number) => number {
  if (Math.abs(p) < 1) return prepareSettling(p, drawbar, start);
  const half: number = start / 2;
  const sine: number = Math.sin(half);
  const cosine: number = Math.cos(half);
  if (Math.abs(p) === 1) {
    // u = tan(γ/2) = S/C with root r = sign p; 1/(u − r) = 1/(u₀ − r) − κs/2.
    // In homogeneous form the point (C − K κ s/2, r(C − K κ s/2) + K),
    // K = S − r C, moves on a straight line that misses the origin, so the
    // swept angle of γ/2 is the angle between its ends.
    const r: number = Math.sign(p);
    const k: number = sine - r * cosine;
    const rate: number = k * curvature;
    return (s: number): number => {
      const x: number = cosine - (rate * s) / 2;
      return angleBetween(cosine, sine, x, r * x + k);
    };
  }
  // u = P + Q tan φ, P = 1/p, Q = sqrt(1 − P²), φ = φ₀ + Q κ s / 2.
  const big: number = 1 / p;
  const q: number = Math.sqrt((1 - big) * (1 + big));
  const phase: number = Math.atan2(sine - big * cosine, q * cosine);
  const wound: (phase: number) => number = prepareWound(big, q);
  const before: number = wound(phase);
  const rate: number = q * curvature;
  return (s: number): number => wound(phase + (rate * s) / 2) - before;
}

/*
 * The change of γ/2 on a tractrix with a stable steady state, |p| < 1.
 *
 * With r = tan(γ* / 2) = p / (1 + sqrt(1 − p²)) the Möbius coordinate
 * q = (u − r) / (1 − r u) decays as e^(−λ s), λ = sqrt(1 − p²) / d, and
 * u = (q + r) / (1 + r q). As q moves monotonically, the point
 * (1 + r q, q + r), whose angle is γ/2, runs along a straight segment that
 * misses the origin (it would need r² = 1), so the angle it sweeps is the
 * angle between its ends. Each end is scaled by a positive factor, 1/|q₀| and
 * then 1/e^(−λs) when that exceeds 1, so neither overflows on a long reverse.
 */
function prepareSettling(
  p: number,
  drawbar: number,
  start: number,
): (s: number) => number {
  const root: number = Math.sqrt((1 - p) * (1 + p));
  const steady: number = Math.asin(p);
  const r: number = p / (1 + root);
  const q0: number =
    Math.sin((start - steady) / 2) / Math.cos((start + steady) / 2);
  if (q0 === 0) return (): number => 0;
  const sign: number = Math.sign(q0);
  const inverse: number = 1 / Math.abs(q0);
  const ratio: number = root / drawbar;
  const slant: number = r * sign;
  const scaled: number = r * inverse;
  const x0: number = inverse + slant;
  const y0: number = sign + scaled;
  return (s: number): number => {
    const exponent: number = ratio * s;
    if (exponent >= 0) {
      const decay: number = Math.exp(-exponent);
      return angleBetween(
        x0,
        y0,
        inverse + slant * decay,
        sign * decay + scaled,
      );
    }
    const growth: number = Math.exp(exponent);
    return angleBetween(
      x0,
      y0,
      inverse * growth + slant,
      sign + scaled * growth,
    );
  };
}

/*
 * γ/2 on the wheeling tractrix, |p| > 1, continuous in φ: atan(P + Q tan φ)
 * jumps by −π each time φ passes π/2 (mod π), and the floor term adds π there.
 */
function prepareWound(big: number, q: number): (phase: number) => number {
  return (phase: number): number =>
    Math.atan(big + q * Math.tan(phase)) +
    Math.PI * Math.floor((phase + Math.PI / 2) / Math.PI);
}

/*
 * The signed angle from the direction (ax, ay) to (bx, by), in (−π, π].
 */
function angleBetween(ax: number, ay: number, bx: number, by: number): number {
  return Math.atan2(ax * by - ay * bx, ax * bx + ay * by);
}
