import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieMotionTrajectoryInterval,
  IAutoMovieProjectile,
  IAutoMovieProjectileDragInterval,
  IAutoMovieProjectileFlight,
  IAutoMovieProjectileState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineMotionTrajectory } from "../../motion/AutoMovieEngineMotionTrajectory";
import { AIR_DENSITY } from "./AIR_DENSITY";
import { PROJECTILE_DRAG_INTEGRATION } from "./PROJECTILE_DRAG_INTEGRATION";

/*
 * Private implementation of the projectile operation and its related readers.
 */
export namespace ProjectileDragFlightImplementation {
  type Chunk = IAutoMovieIntegrateMotionTrajectory.ITrajectory;

  const START_SEARCH: unique symbol = Symbol();

  interface IUnrestrictedFlight extends IAutoMovieProjectileFlight {
    [START_SEARCH](through: number): ISearch;
  }

  /** Dense output used while resolving an individual finite contact search. */
  export interface ISearch {
    readonly flight: IAutoMovieProjectileFlight;
    finish(through: number): IAutoMovieProjectileFlight;
  }

  /** Bind a finite contact search to the launch's own integration. */
  export function prepareSearch(
    projectile: IAutoMovieProjectile,
    through: number,
  ): ISearch | undefined {
    const source: IAutoMovieProjectileFlight =
      projectile.flight ?? prepareProjectileDragFlight(projectile);
    return START_SEARCH in source
      ? (source as IUnrestrictedFlight)[START_SEARCH](through)
      : undefined;
  }

  /*
   * A projectile's flight under gravity and quadratic drag, read by time: `dx/dt
   * = v`, `dv/dt = gravity - k |v| v` with `k = rho Cd A / (2 m)`, solved by the
   * engine's one fixed-step integrator (`integrateMotionTrajectory`, classical
   * Runge-Kutta read by cubic Hermite) from the launch.
   *
   * The step is chosen once per flight by step doubling (Press et al., Numerical
   * Recipes, 3rd ed., 2007, sec. 17.2): from the integrator's own default step,
   * the step is halved until one step and two half steps from the launch differ,
   * divided by 15 (the fourth-order method's `2^4 - 1`), by no more than
   * `TOLERANCE` metres per second of the step, so the error over a flight of `T`
   * seconds stays near `TOLERANCE T`. The probe starts at the launch with the
   * speed the flight can reach at most: a body faster than its terminal speed
   * `sqrt(|g| / k)` only slows, one slower only approaches it, so the speed never
   * exceeds the larger of the two, where the drag's acceleration is largest. With
   * zero drag and nonzero gravity the global speed bound is Infinity; the finite
   * launch speed suffices for the step probe because acceleration is constant.
   * The halving stops at the 52 bits of a double's mantissa, past which a step
   * cannot shrink.
   *
   * The flight is integrated in chunks of `CHUNK` steps, each started from the
   * previous chunk's end. A finite horizon prepares dense output through the
   * chunk containing its endpoint, as in SciPy 1.15.3 `solve_ivp` with
   * `dense_output`. Without a horizon only the launch chunk is retained.
   * Times before launch read the launch state. Projectile data must remain
   * unchanged while its reader is used.
   * Parameter projectile: A projectile with drag.
   * Parameter through: The optional last prepared second after launch.
   * Returns: The flight's reader.
   * When launch vectors, speed/gravity norms, drag
   * coefficients or their derived positive-drag bound are invalid or
   * unrepresentable; reader methods reject an unbounded time or a read beyond
   * a prepared horizon.
   */
  export function prepareProjectileDragFlight(
    projectile: IAutoMovieProjectile,
    through?: number,
  ): IAutoMovieProjectileFlight {
    const end: number | undefined =
      through === undefined ? undefined : flightTime(through);
    const drag: IAutoMovieProjectile.IDrag = projectile.drag!;
    const density: number = drag.density ?? AIR_DENSITY;
    for (const [name, value] of [
      ["coefficient", drag.coefficient],
      ["area", drag.area],
      ["density", density],
    ] as const)
      if (value < 0)
        throw new RangeError(
          `projectile drag ${name} must be non-negative, but was ${value}`,
        );
    if (drag.mass <= 0)
      throw new RangeError(
        `projectile drag mass must be positive, but was ${drag.mass}`,
      );
    const zeroDrag: boolean =
      density === 0 || drag.coefficient === 0 || drag.area === 0;
    const k: number = zeroDrag
      ? 0
      : (density * drag.coefficient * drag.area) / drag.mass / 2;
    if (!zeroDrag && k === 0)
      throw new RangeError(
        "projectile drag factor must retain its positive magnitude",
      );
    // The density, coefficient and area product can overflow binary64.
    if (k === Infinity)
      throw new RangeError("projectile drag factor overflows binary64");
    const g: IAutoMovieVector3 = projectile.gravity;
    function f(
      _: number,
      x: readonly number[],
    ): IAutoMovieIntegrateMotionTrajectory.IRate {
      const speed: number = Math.hypot(x[3]!, x[4]!, x[5]!);
      return {
        dx: [
          x[3]!,
          x[4]!,
          x[5]!,
          g.x - k * speed * x[3]!,
          g.y - k * speed * x[4]!,
          g.z - k * speed * x[5]!,
        ],
      };
    }
    const x0: number[] = [
      projectile.origin.x,
      projectile.origin.y,
      projectile.origin.z,
      projectile.velocity.x,
      projectile.velocity.y,
      projectile.velocity.z,
    ];

    // The probe: the launch point moving along the launch direction at the
    // largest speed the flight can reach.
    const v0: number = AutoMovieEngineVector3.length(projectile.velocity);
    const gravity: number = AutoMovieEngineVector3.length(g);

    const terminal: number =
      gravity > 0 ? (k > 0 ? Math.sqrt(gravity / k) : Infinity) : 0;

    const fastest: number = Math.max(v0, terminal);
    const probeSpeed: number = k === 0 ? v0 : fastest;
    const along: IAutoMovieVector3 =
      v0 > 0
        ? AutoMovieEngineVector3.scale(projectile.velocity, probeSpeed / v0)
        : gravity > 0
          ? AutoMovieEngineVector3.scale(g, probeSpeed / gravity)
          : { x: 0, y: 0, z: 0 };
    const probe: number[] = [...x0.slice(0, 3), along.x, along.y, along.z];
    let h: number =
      AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep();
    for (let halving: number = 0; halving < 52; halving++) {
      const whole: number[] =
        AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
          f,
          x0: probe,
          start: 0,
          end: h,
          h,
        }).at(h).x;
      const halves: number[] =
        AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
          f,
          x0: probe,
          start: 0,
          end: h,
          h: h / 2,
        }).at(h).x;
      const error: number =
        Math.hypot(
          halves[0]! - whole[0]!,
          halves[1]! - whole[1]!,
          halves[2]! - whole[2]!,
        ) / 15;
      if (error <= PROJECTILE_DRAG_INTEGRATION.tolerance * h) break;
      h /= 2;
    }

    const span: number = PROJECTILE_DRAG_INTEGRATION.chunk * h;
    function integrate(
      index: number,
      start: number[],
    ): IAutoMovieIntegrateMotionTrajectory.ITrajectory {
      return AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
        f,
        x0: start,
        start: index * span,
        end: (index + 1) * span,
        h,
      });
    }
    const launch: IAutoMovieIntegrateMotionTrajectory.ITrajectory = integrate(
      0,
      x0,
    );
    function advance(index: number, previous: Chunk): Chunk {
      return integrate(index, previous.at(previous.end).x);
    }
    function replay(index: number, first: number, seed: Chunk): Chunk {
      let trajectory: Chunk = seed;
      for (let c: number = first + 1; c <= index; c++)
        trajectory = advance(c, trajectory);
      return trajectory;
    }

    // Keep whole chunks so the last read still exposes the original cubic
    // interval even at a chunk join. Like SciPy's OdeSolution, each saved local
    // interpolant is selected by time.
    // https://docs.scipy.org/doc/scipy-1.15.3/reference/generated/scipy.integrate.OdeSolution.html
    function extend(chunks: Chunk[], index: number): Chunk {
      if (index >= 2 ** 32 - 1)
        throw new RangeError("projectile flight requires too many chunks");
      for (let c: number = chunks.length; c <= index; c++)
        chunks.push(advance(c, chunks[c - 1]!));
      return chunks[index]!;
    }
    function reader(
      chunk: (index: number) => Chunk,
      horizon?: number,
    ): IAutoMovieProjectileFlight {
      function trajectory(t: number): Chunk {
        if (horizon !== undefined && t > horizon)
          throw new RangeError("projectile flight time exceeds prepared horizon");
        return chunk(Math.floor(t / span));
      }
      return {
        step: h,
        fastest,
        interval(t: number): IAutoMovieProjectileDragInterval {
          const time: number = flightTime(t);
          const data: IAutoMovieMotionTrajectoryInterval =
            trajectory(time).interval!(time);
          return {
            start: data.start,
            end: data.end,
            startState: {
              position: {
                x: data.startState[0]!,
                y: data.startState[1]!,
                z: data.startState[2]!,
              },
              velocity: {
                x: data.first[0]!,
                y: data.first[1]!,
                z: data.first[2]!,
              },
            },
            endState: {
              position: {
                x: data.endState[0]!,
                y: data.endState[1]!,
                z: data.endState[2]!,
              },
              velocity: { x: data.last[0]!, y: data.last[1]!, z: data.last[2]! },
            },
          };
        },
        at(t: number): IAutoMovieProjectileState {
          const time: number = flightTime(t);
          const x: number[] = trajectory(time).at(time).x;
          return {
            position: { x: x[0]!, y: x[1]!, z: x[2]! },
            velocity: { x: x[3]!, y: x[4]!, z: x[5]! },
          };
        },
      };
    }
    if (end !== undefined) {
      const chunks: Chunk[] = [launch];
      extend(chunks, Math.floor(end / span));
      return reader((index: number): Chunk => chunks[index]!, end);
    }
    function startSearch(through: number): ISearch {
      const chunks: Chunk[] = [launch];
      return {
        flight: reader(
          (index: number): Chunk => extend(chunks, index),
          flightTime(through),
        ),
        finish(lastTime: number): IAutoMovieProjectileFlight {
          const last: number = Math.floor(flightTime(lastTime) / span);
          const seed: Chunk = extend(chunks, last);
          const retained: readonly Chunk[] = chunks.slice(0, last + 1);
          return reader((index: number): Chunk =>
            index <= last ? retained[index]! : replay(index, last, seed),
          );
        },
      };
    }
    const unrestricted: IAutoMovieProjectileFlight = reader(
      (index: number): Chunk => replay(index, 0, launch),
    );
    return Object.defineProperty(unrestricted, START_SEARCH, {
      value: startSearch,
    });
  }

  /*
   * Reject an unbounded chunk request before allocation; finite prelaunch reads
   * hold the launch.
   */
  function flightTime(t: number): number {
    if (t === Infinity)
      throw new RangeError("projectile flight time must be bounded");
    return Math.max(0, t);
  }
}
