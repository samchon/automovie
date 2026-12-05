import {
  IAutoMovieVector3,
  type IAutoMovieBallisticSolution,
  type IAutoMovieClip,
  type IAutoMovieProjectile,
  type IAutoMovieProjectileFlight,
  type IAutoMovieProjectileState,
  type IAutoMovieQuaternion,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { AutoMovieEngineGravity } from "./AutoMovieEngineGravity";
import { AIR_DENSITY } from "../internal/physical-air/AIR_DENSITY";
import { prepareProjectileDragFlight } from "../internal/projectile-flight/prepareProjectileDragFlight";
import { prepareBallisticProjectileKinematics } from "../internal/projectile-flight/prepareBallisticProjectileKinematics";

/**
 * Air properties and projectile flight through them.
 *
 * Every drag law reads this air when its caller states none: the ICAO
 * Standard Atmosphere at mean sea level, 15 °C and 101 325 Pa (ICAO Doc 7488;
 * ISO 2533:1975). Air at another height or temperature is the caller's to
 * state.
 */
export namespace AutoMovieEngineAir {
  /** Sea-level standard air density, 1.225 kg/m³. */
  export const DENSITY: number = AIR_DENSITY;

  /** Sea-level standard speed of sound, in m/s, in the air of `DENSITY`. */
  export const SOUND: number = 340.294;

  /**
   * Prepare a reader of a projectile's state `t` seconds after launch.
   *
   * Without drag it is the closed form `p = origin + v·t + ½·g·t²`; with drag,
   * the projectile's own flight or one solved here once, holding the launch
   * state before `t = 0`. An attitude adds the rotation: `+Z` turned onto the
   * velocity, the launch rotation spun by `rate·t` about the axis, or the
   * launch rotation kept.
   */
  export function prepareProjectile(
    p: IAutoMovieProjectile,
  ): (t: number) => IAutoMovieProjectileState {
    const flight: IAutoMovieProjectileFlight | undefined =
      p.drag === undefined
        ? undefined
        : (p.flight ??
          prepareProjectileDragFlight(p));
    const state: (t: number) => IAutoMovieProjectileState =
      flight === undefined
        ? prepareBallisticProjectileKinematics(p).state
        : (t: number): IAutoMovieProjectileState => flight.at(t);
    if (p.attitude === undefined) return state;
    switch (p.attitude.kind) {
      case "velocity":
        return (t: number): IAutoMovieProjectileState => {
          const moved: IAutoMovieProjectileState = state(t);
          return {
            ...moved,
            rotation:
              AutoMovieEngineVector3.length(moved.velocity) > 0
                ? AutoMovieEngineMath.rotationBetween(FORWARD, moved.velocity)
                : IDENTITY,
          };
        };
      case "spin": {
        const launched: IAutoMovieQuaternion = p.attitude.rotation ?? IDENTITY;
        const rate: number = p.attitude.rate;
        const turned: (angleDeg: number) => IAutoMovieQuaternion =
          AutoMovieEngineQuaternion.prepareAxisAngle(p.attitude.axis);
        return (t: number): IAutoMovieProjectileState => ({
          ...state(t),
          rotation: AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(launched, turned(rate * t)),
          ),
        });
      }
      case "fixed": {
        const rotation: IAutoMovieQuaternion = p.attitude.rotation ?? IDENTITY;
        return (t: number): IAutoMovieProjectileState => ({
          ...state(t),
          rotation,
        });
      }
    }
  }

  /**
   * Bake a projectile's position and attitude into a node clip at `fps`.
   *
   * The first key is at zero and the last is at `duration`. The stated
   * attitude supplies the rotation, or the model's forward axis follows its
   * world velocity. Prepare a drag flight through the closing key before
   * sampling it.
   */
  export function projectileTrajectory(
    node: string,
    p: IAutoMovieProjectile,
    duration: number,
    fps: number = 30,
  ): IAutoMovieClip {
    if (duration <= 0)
      throw new RangeError(
        `projectile trajectory duration must be > 0 seconds, but was ${duration}`,
      );
    if (fps <= 0)
      throw new RangeError(
        `projectile trajectory fps must be > 0, but was ${fps}`,
      );

    const flight: IAutoMovieProjectile =
      p.drag === undefined || p.flight !== undefined
        ? p
        : {
            ...p,
            flight: prepareProjectileDragFlight(
              p,
              duration,
            ),
          };
    const at: (t: number) => IAutoMovieProjectileState = prepareProjectile(
      flight,
    );
    const count: number = Math.max(1, Math.round(duration * fps));
    const times: number[] = [];
    const pos: number[] = [];
    const rot: number[] = [];
    for (let i: number = 0; i <= count; ++i) {
      const t: number = (i / count) * duration;
      const { position, velocity, rotation }: IAutoMovieProjectileState =
        at(t);
      times.push(t);
      pos.push(position.x, position.y, position.z);

      // A stated attitude turns the body; without one the nose follows the arc.
      const q: IAutoMovieQuaternion =
        rotation ??
        AutoMovieEngineMath.rotationBetween(PROJECTILE_FORWARD, velocity);
      rot.push(q.x, q.y, q.z, q.w);
    }
    return {
      id: `trajectory:${node}`,
      name: null,
      duration,
      loop: "none",
      tracks: [
        {
          channel: { kind: "node", node, path: "translation" },
          times,
          values: pos,
          interpolation: "linear",
        },
        {
          channel: { kind: "node", node, path: "rotation" },
          times,
          values: rot,
          interpolation: "linear",
        },
      ],
    };
  }

  /**
   * Prepare a solver of the launch velocity that lands a fixed-speed shot.
   *
   * The inverse of {@link prepareProjectile}, without drag. `arc` picks the
   * flat direct or the lobbed high solution of the range equation
   * `tanθ = (s² ± √(s⁴ − g(g·d² + 2h·s²))) / (g·d)`; a vertical target is
   * solved along gravity, and zero gravity shoots down the sightline. The
   * solver returns `null` out of range, and always for a non-positive speed.
   */
  export function prepareSolveBallisticLaunch(
    origin: IAutoMovieVector3,
    speed: number,
    gravity: IAutoMovieVector3 = AutoMovieEngineGravity.DOWN,
    arc: "direct" | "high" = "direct",
  ): (target: IAutoMovieVector3) => IAutoMovieBallisticSolution | null {
    if (speed <= 0) return (): null => null;

    const g: number = AutoMovieEngineVector3.length(gravity);

    // No gravity: a straight shot down the sightline.
    if (g < 1e-9)
      return (
        target: IAutoMovieVector3,
      ): IAutoMovieBallisticSolution | null => {
      const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        target,
        origin,
      );
      const range: number = AutoMovieEngineVector3.length(delta);
      if (range < 1e-9) return null;
      return {
        velocity: AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.normalize(delta),
          speed,
        ),
        time: range / speed,
      };
    };

    const up: IAutoMovieVector3 = AutoMovieEngineVector3.scale(gravity, -1 / g); // unit "up" (against gravity)
    const s2: number = speed * speed;
    const s4: number = s2 * s2;
    const high: boolean = arc === "high";
    const muzzles: readonly IMuzzle[] = [speed, -speed].map(
      (v: number): IMuzzle => ({
        v,
        v2: v * v,
        velocity: AutoMovieEngineVector3.scale(up, v),
      }),
    );
    return (
      target: IAutoMovieVector3,
    ): IAutoMovieBallisticSolution | null => {
      const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        target,
        origin,
      );
      const h: number = AutoMovieEngineVector3.dot(delta, up); // signed height along up
      const horizontal: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        delta,
        AutoMovieEngineVector3.scale(up, h),
      );
      const d: number = AutoMovieEngineVector3.length(horizontal);

      // Purely vertical target: fire straight up/down; solve when it reaches h.
      if (d < 1e-9) {
        // origin + v·t + ½·(−g)·t² = h with v = ±speed along up, i.e.
        // ½·g·t² − v·t + h = 0 → t = (v ± √(v²−2gh)) / g. `arc` picks among the
        // strictly-positive crossings exactly as the range equation's ±root does
        // (#1142): `direct` is the faster, lower flight (the rising first contact
        // overhead; fired straight down at a target below), `high` the lobbed one
        // (the descending re-crossing overhead; fired up and falling past a target
        // below). Firing away from the target contributes no positive root, so the
        // sweep over both muzzle signs self-selects the feasible flights.
        let best: IAutoMovieBallisticSolution | null = null;
        for (const muzzle of muzzles) {
          const disc: number = muzzle.v2 - 2 * g * h;
          if (disc < 0) continue;
          const root: number = Math.sqrt(disc);
          for (const t of [(muzzle.v - root) / g, (muzzle.v + root) / g]) {
            if (t <= 1e-9) continue;
            if (
              best === null ||
              (high ? t > best.time : t < best.time)
            )
              best = { velocity: muzzle.velocity, time: t };
          }
        }
        return best === null
          ? null
          : { velocity: { ...best.velocity }, time: best.time };
      }

      // Range equation for the launch angle θ above the horizontal.
      const disc: number = s4 - g * (g * d * d + 2 * h * s2);
      if (disc < 0) return null; // out of range at this speed
      const root: number = Math.sqrt(disc);
      const tanTheta: number = (s2 + (high ? root : -root)) / (g * d);
      const cosTheta: number = 1 / Math.sqrt(1 + tanTheta * tanTheta);
      const sinTheta: number = tanTheta * cosTheta;

      const horizontalDir: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        horizontal,
        1 / d,
      );
      const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(horizontalDir, speed * cosTheta),
        AutoMovieEngineVector3.scale(up, speed * sinTheta),
      );
      return { velocity, time: d / (speed * cosTheta) };
    };
  }

  /**
   * Solve the launch that leads a moving target to where it will be.
   *
   * `targetAt(t)` is the target's world position at flight time `t`. The
   * flight time is iterated to a fixed point through
   * {@link prepareSolveBallisticLaunch}; it settles when the target is slower
   * than the shot. Otherwise the closest of `iterations` solves is returned.
   * `null` when an iterate is out of range or the speed is non-positive.
   */
  export function solveMovingLaunch(
    origin: IAutoMovieVector3,
    targetAt: (t: number) => IAutoMovieVector3,
    speed: number,
    gravity: IAutoMovieVector3 = AutoMovieEngineGravity.DOWN,
    arc: "direct" | "high" = "direct",
    iterations: number = 8,
  ): IAutoMovieBallisticSolution | null {
    if (speed <= 0) return null;
    if (iterations < 1) return null;

    const initialTarget: IAutoMovieVector3 = targetAt(0);

    // Track the closest solve by fixed-point residual |hitTime − t|, not just the
    // last iterate: when the target outpaces the fixed point the iteration can
    // oscillate rather than settle, and the final guess need not be the nearest
    // one visited. Converged shots hit the `settled` early-out, where the last
    // iterate IS the minimum, so tracking only changes the un-settled tail.
    let t: number =
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(initialTarget, origin),
      ) / speed;
    const solve: (
      target: IAutoMovieVector3,
    ) => IAutoMovieBallisticSolution | null = prepareSolveBallisticLaunch(
      origin,
      speed,
      gravity,
      arc,
    );
    let best: IAutoMovieBallisticSolution | null = null;
    let bestResidual: number = Infinity;
    for (let i: number = 0; i < iterations; ++i) {
      const solution: IAutoMovieBallisticSolution | null = solve(targetAt(t));
      if (solution === null) return null; // out of range at this iterate
      const residual: number = Math.abs(solution.time - t);
      if (residual < bestResidual) {
        bestResidual = residual;
        best = solution;
      }
      if (residual < 1e-6) return best; // settled onto the meeting point
      t = solution.time;
    }
    return best; // capped without settling: the closest lead found
  }
}

/** A vertical launch at the stated speed, up or down. */
interface IMuzzle {
  /** Signed speed along up, in m/s. */
  v: number;

  /** The squared speed. */
  v2: number;

  /** The launch velocity. */
  velocity: IAutoMovieVector3;
}

/** Model forward, +Z, which a velocity attitude turns onto the flight. */
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/** Identity rotation, for a launch rotation left unstated. */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** Projectile forward, +Z, which its trajectory rotates onto the flight. */
const PROJECTILE_FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
