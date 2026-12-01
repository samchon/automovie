import {
  type IAutoMovieBallisticSolution,
  type IAutoMovieClip,
  type IAutoMovieProjectile,
  type IAutoMovieProjectileFlight,
  type IAutoMovieProjectileState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AIR_DENSITY } from "./internal/AIR_DENSITY";
import { AutoMovieEngineVector3 } from "../math/AutoMovieEngineVector3";
import { ProjectileDragFlightImplementation } from "./internal/ProjectileDragFlightImplementation";
import { AutoMovieEngineKinematics } from "../kinematics/AutoMovieEngineKinematics";
import type { IAutoMovieQuaternion } from "@automovie/interface";
import { AutoMovieEngineQuaternion } from "../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineGravity } from "./AutoMovieEngineGravity";

/**
 * The air's one owner: the density every drag law reads when its caller states
 * none, so an arrow, a ball and round shot fly through the same air.
 *
 * The value is the density of the ICAO Standard Atmosphere at mean sea level,
 * 1.225 kg/m³, defined there with the sea-level temperature 15 °C and pressure
 * 101 325 Pa (ICAO Doc 7488, Manual of the ICAO Standard Atmosphere; ISO
 * 2533:1975). A film's air at another height or temperature is the caller's to
 * state.
 */
export namespace AutoMovieEngineAir {
  /**
   * The density of the ICAO Standard Atmosphere at mean sea level, kg/m³: 1.225
   * (ICAO Doc 7488; ISO 2533:1975).
   */
  export const DENSITY: number = AIR_DENSITY;

  /**
   * The speed of sound in the ICAO Standard Atmosphere at mean sea level, m/s:
   * 340.294 (ICAO Doc 7488), the same air as `DENSITY`.
   */
  export const SOUND: number = 340.294;

  /**
   * Evaluate a {@link IAutoMovieProjectile} at time `t` seconds. Without drag,
   * the closed form with no integration error: `p = origin + v·t + ½·g·t²`,
   * `v(t) = v
   *
   * - G·t`. With drag, the integrated flight of {@link projectileDragFlight},
   *   which holds the launch state before `t = 0`. With an attitude, the state
   *   also carries the body's rotation: the model's `+Z`turned onto the
   *   velocity, the launch rotation turned about the spin axis by the rate
   *   times`t`, or the launch rotation kept.
   */
  export function projectileAt(
    p: IAutoMovieProjectile,
    t: number,
  ): IAutoMovieProjectileState {
    return prepareProjectile(p)(t);
  }

  /**
   * Prepare a projectile for reading at any second: `projectileAt` of it, with
   * a drag flight solved once here unless the projectile carries its own. The
   * projectile stays unchanged while the reader is used.
   */
  export function prepareProjectile(
    p: IAutoMovieProjectile,
  ): (seconds: number) => IAutoMovieProjectileState {
    const flight: IAutoMovieProjectileFlight | undefined =
      p.drag === undefined
        ? undefined
        : (p.flight ??
          ProjectileDragFlightImplementation.projectileDragFlight(p));
    return (t: number): IAutoMovieProjectileState => {
      const state: IAutoMovieProjectileState =
        flight === undefined
          ? {
              position: AutoMovieEngineVector3.add(
                AutoMovieEngineVector3.add(
                  p.origin,
                  AutoMovieEngineVector3.scale(p.velocity, t),
                ),
                AutoMovieEngineVector3.scale(p.gravity, 0.5 * t * t),
              ),
              velocity: AutoMovieEngineVector3.add(
                p.velocity,
                AutoMovieEngineVector3.scale(p.gravity, t),
              ),
            }
          : flight.at(t);
      if (p.attitude === undefined) return state;
      switch (p.attitude.kind) {
        case "velocity":
          return {
            ...state,
            rotation:
              AutoMovieEngineVector3.length(state.velocity) > 0
                ? AutoMovieEngineKinematics.aimRotation(FORWARD, state.velocity)
                : IDENTITY,
          };
        case "spin":
          return {
            ...state,
            rotation: AutoMovieEngineQuaternion.normalize(
              AutoMovieEngineQuaternion.multiply(
                p.attitude.rotation ?? IDENTITY,
                AutoMovieEngineQuaternion.fromAxisAngle(
                  p.attitude.axis,
                  p.attitude.rate * t,
                ),
              ),
            ),
          };
        case "fixed":
          return { ...state, rotation: p.attitude.rotation ?? IDENTITY };
      }
    };
  }

  /**
   * Bake a projectile's flight into an {@link IAutoMovieClip} for its scene
   * node: position sampled from {@link projectileAt} at `fps`, plus a rotation
   * track that keeps the model's forward (+Z) pointing down the arc's velocity,
   * so the arrow noses over as it falls. This is the projectile half of the
   * `launch` verb (paired with the aim `solveBallisticLaunch` computed): the
   * host applies the clip to the thrown prop and plays it through
   * `sampleClip`.
   *
   * Samples the closed-form solution, so there is no integration drift; the
   * last key lands exactly on `duration`.
   */
  export function projectileTrajectory(
    node: string,
    p: IAutoMovieProjectile,
    duration: number,
    fps: number = 30,
  ): IAutoMovieClip {
    /*
     * Bake a projectile's flight into an IAutoMovieClip for its scene node:
     * position sampled from projectileAt at `fps`, plus a rotation track
     * that keeps the model's forward (+Z) pointing down the arc's velocity, so the
     * arrow noses over as it falls. This is the projectile half of the `launch`
     * verb (paired with the aim `solveBallisticLaunch` computed): the host applies
     * the clip to the thrown prop and plays it through `sampleClip`.
     *
     * Samples the closed-form solution, so there is no integration drift; the last
     * key lands exactly on `duration`.
     */
    if (duration <= 0)
      throw new RangeError(
        `projectile trajectory duration must be > 0 seconds, but was ${duration}`,
      );
    if (fps <= 0)
      throw new RangeError(
        `projectile trajectory fps must be > 0, but was ${fps}`,
      );

    const at: (seconds: number) => IAutoMovieProjectileState =
      prepareProjectile(p);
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
        AutoMovieEngineKinematics.aimRotation(PROJECTILE_FORWARD, velocity);
      rot.push(q.x, q.y, q.z, q.w);
    }
    return {
      id: `trajectory:${node}`,
      name: null,
      duration,
      loop: false,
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
   * Solve the **launch velocity** that lands a projectile fired from `origin`
   * at fixed `speed` onto `target` under a constant `gravity`: the inverse of
   * the forward {@link projectileAt} simulation, and the missing half of the
   * `launch` verb (the model says "loose the arrow at speed s"; the engine
   * finds the aim that connects). Returns `null` when the target is out of
   * range at that speed.
   *
   * Under downward gravity a target has two firing arcs (a flat **direct** shot
   * and a lobbed **high** one) selected by `arc`; the direct arc is the
   * default. With zero gravity it degenerates to a straight shot along the
   * sightline. The horizontal solve uses the standard range equation `tanθ =
   * (s² ± √(s⁴ − g(g·d²
   *
   * - 2h·s²))) / (g·d)`; a purely vertical target is handled on its own (no
   *   horizontal direction to aim along).
   */
  export function solveBallisticLaunch(
    origin: IAutoMovieVector3,
    target: IAutoMovieVector3,
    speed: number,
    gravity: IAutoMovieVector3 = AutoMovieEngineGravity.DOWN,
    arc: "direct" | "high" = "direct",
  ): IAutoMovieBallisticSolution | null {
    /*
     * Solve the **launch velocity** that lands a projectile fired from `origin` at
     * fixed `speed` onto `target` under a constant `gravity`: the inverse of the
     * forward projectileAt simulation, and the missing half of the `launch`
     * verb (the model says "loose the arrow at speed s"; the engine finds the aim
     * that connects). Returns `null` when the target is out of range at that
     * speed.
     *
     * Under downward gravity a target has two firing arcs (a flat **direct** shot
     * and a lobbed **high** one) selected by `arc`; the direct arc is the default.
     * With zero gravity it degenerates to a straight shot along the sightline. The
     * horizontal solve uses the standard range equation `tanθ = (s² ± √(s⁴ −
     * g(g·d²
     *
     * - 2h·s²))) / (g·d)`; a purely vertical target is handled on its own (no
     *   horizontal direction to aim along).
     */
    if (speed <= 0) return null;

    const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      target,
      origin,
    );
    const g: number = AutoMovieEngineVector3.length(gravity);

    // No gravity: a straight shot down the sightline.
    if (g < 1e-9) {
      const range: number = AutoMovieEngineVector3.length(delta);
      if (range < 1e-9 || speed <= 0) return null;
      return {
        velocity: AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.normalize(delta),
          speed,
        ),
        hitTime: range / speed,
      };
    }

    const up: IAutoMovieVector3 = AutoMovieEngineVector3.scale(gravity, -1 / g); // unit "up" (against gravity)
    const h: number = AutoMovieEngineVector3.dot(delta, up); // signed height along up
    const horizontal: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      delta,
      AutoMovieEngineVector3.scale(up, h),
    );
    const d: number = AutoMovieEngineVector3.length(horizontal);
    const s2: number = speed * speed;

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
      for (const v of [speed, -speed]) {
        const disc: number = v * v - 2 * g * h;
        if (disc < 0) continue;
        const root: number = Math.sqrt(disc);
        for (const t of [(v - root) / g, (v + root) / g]) {
          if (t <= 1e-9) continue;
          if (
            best === null ||
            (arc === "high" ? t > best.hitTime : t < best.hitTime)
          )
            best = { velocity: AutoMovieEngineVector3.scale(up, v), hitTime: t };
        }
      }
      return best;
    }

    // Range equation for the launch angle θ above the horizontal.
    const disc: number = s2 * s2 - g * (g * d * d + 2 * h * s2);
    if (disc < 0) return null; // out of range at this speed
    const root: number = Math.sqrt(disc);
    const tanTheta: number = (s2 + (arc === "high" ? root : -root)) / (g * d);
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
    return { velocity, hitTime: d / (speed * cosTheta) };
  }

  /**
   * Solve the launch that **leads a moving target**: the aim that lands the
   * projectile where the target _will be_, not where it is. `targetAt(t)` gives
   * the target's world position at flight-time `t` (e.g. its animated base plus
   * root travel). This is the reactive event the `launch` verb promises against
   * a mover ("shoot him off his galloping horse") without the model timing it.
   *
   * A fixed-point iteration on the time of flight: guess `t` from the target's
   * current distance, {@link solveBallisticLaunch aim} at `targetAt(t)`, take
   * that solve's `hitTime` as the next `t`, and repeat until it settles. It
   * converges when the target is slower than the projectile (each aim
   * overshoots the last miss by less); a target that outruns the shot never
   * settles, so the loop is capped at `iterations` and returns the closest
   * solve found. Returns `null` when the intercept is out of range at that
   * speed (or the speed is non-positive).
   */
  export function solveMovingLaunch(
    origin: IAutoMovieVector3,
    targetAt: (t: number) => IAutoMovieVector3,
    speed: number,
    gravity: IAutoMovieVector3 = AutoMovieEngineGravity.DOWN,
    arc: "direct" | "high" = "direct",
    iterations: number = 8,
  ): IAutoMovieBallisticSolution | null {
    /*
     * Solve the launch that **leads a moving target**: the aim that lands the
     * projectile where the target _will be_, not where it is. `targetAt(t)` gives
     * the target's world position at flight-time `t` (e.g. its animated base plus
     * root travel). This is the reactive event the `launch` verb promises against a
     * mover ("shoot him off his galloping horse") without the model timing it.
     *
     * A fixed-point iteration on the time of flight: guess `t` from the target's
     * current distance, solveBallisticLaunchaim at `targetAt(t)`, take that
     * solve's `hitTime` as the next `t`, and repeat until it settles. It converges
     * when the target is slower than the projectile (each aim overshoots the last
     * miss by less); a target that outruns the shot never settles, so the loop is
     * capped at `iterations` and returns the closest solve found. Returns `null`
     * when the intercept is out of range at that speed (or the speed is
     * non-positive).
     */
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
    let best: IAutoMovieBallisticSolution | null = null;
    let bestResidual: number = Infinity;
    for (let i: number = 0; i < iterations; ++i) {
      const solution: IAutoMovieBallisticSolution | null = AutoMovieEngineAir.solveBallisticLaunch(
        origin,
        targetAt(t),
        speed,
        gravity,
        arc,
      );
      if (solution === null) return null; // out of range at this iterate
      const residual: number = Math.abs(solution.hitTime - t);
      if (residual < bestResidual) {
        bestResidual = residual;
        best = solution;
      }
      if (residual < 1e-6) return best; // settled onto the meeting point
      t = solution.hitTime;
    }
    return best; // capped without settling: the closest lead found
  }
}

/*
 * A projectile model faces +Z; a velocity attitude turns that onto the flight.
 */
const FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };

/*
 * The identity rotation, a launch rotation left unstated.
 */
const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/*
 * A projectile model faces +Z; its trajectory rotates that onto the flight.
 */
const PROJECTILE_FORWARD: IAutoMovieVector3 = { x: 0, y: 0, z: 1 };
