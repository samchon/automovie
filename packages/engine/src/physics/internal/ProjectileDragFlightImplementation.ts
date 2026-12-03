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
   * = v`, `dv/dt = gravity - k |vRel| vRel` with `k = rho Cd A / (2 m)` and
   * `vRel = v - wind`, solved by the engine's fixed-step integrator
   * (`integrateMotionTrajectory`, classical Runge-Kutta read by cubic Hermite).
   * https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/relative-velocity/
   *
   * The step is chosen once per flight by step doubling (Press et al., Numerical
   * Recipes, 3rd ed., 2007, sec. 17.2): from the integrator's own default step,
   * the step is halved until one step and two half steps from the launch differ,
   * divided by 15 (the fourth-order method's `2^4 - 1`), by no more than
   * `TOLERANCE` metres per second of the step, so the error over a flight of `T`
   * seconds in still air stays near `TOLERANCE T`. The still-air probe uses the
   * speed the flight can reach at most: a body faster than its terminal speed
   * `sqrt(|g| / k)` only slows, one slower only approaches it, so the speed never
   * exceeds the larger of the two, where the drag's acceleration is largest. With
   * zero drag and nonzero gravity the global speed bound is Infinity; the finite
   * launch speed suffices for the step probe because acceleration is constant.
   * With prescribed wind, the same probe uses the launch-relative airspeed.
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
    const wind: IAutoMovieProjectile.IDrag["wind"] =
      k === 0 ? undefined : drag.wind;
    function derivative(
      x: readonly number[],
      relativeX: number,
      relativeY: number,
      relativeZ: number,
    ): IAutoMovieIntegrateMotionTrajectory.IRate {
      const speed: number = Math.hypot(relativeX, relativeY, relativeZ);
      return {
        dx: [
          x[3]!,
          x[4]!,
          x[5]!,
          g.x - k * speed * relativeX,
          g.y - k * speed * relativeY,
          g.z - k * speed * relativeZ,
        ],
      };
    }
    const still: IAutoMovieIntegrateMotionTrajectory.IProps["f"] = (
      _t: number,
      x: readonly number[],
    ): IAutoMovieIntegrateMotionTrajectory.IRate =>
      derivative(x, x[3]!, x[4]!, x[5]!);
    const f: IAutoMovieIntegrateMotionTrajectory.IProps["f"] =
      wind === undefined
        ? still
        : (
            t: number,
            x: readonly number[],
          ): IAutoMovieIntegrateMotionTrajectory.IRate => {
            const air: IAutoMovieVector3 = wind(
              { x: x[0]!, y: x[1]!, z: x[2]! },
              t,
            );
            return derivative(
              x,
              x[3]! - air.x,
              x[4]! - air.y,
              x[5]! - air.z,
            );
          };
    const x0: number[] = [
      projectile.origin.x,
      projectile.origin.y,
      projectile.origin.z,
      projectile.velocity.x,
      projectile.velocity.y,
      projectile.velocity.z,
    ];

    const initial: IAutoMovieVector3 =
      wind === undefined
        ? projectile.velocity
        : AutoMovieEngineVector3.subtract(
            projectile.velocity,
            wind({ ...projectile.origin }, 0),
          );
    const v0: number = AutoMovieEngineVector3.length(initial);
    const gravity: number = AutoMovieEngineVector3.length(g);

    const terminal: number =
      gravity > 0 ? (k > 0 ? Math.sqrt(gravity / k) : Infinity) : 0;

    const fastest: number =
      wind === undefined ? Math.max(v0, terminal) : Infinity;
    const probeSpeed: number = k === 0 ? v0 : Math.max(v0, terminal);
    const along: IAutoMovieVector3 =
      v0 > 0
        ? AutoMovieEngineVector3.scale(initial, probeSpeed / v0)
        : gravity > 0
          ? AutoMovieEngineVector3.scale(g, probeSpeed / gravity)
          : { x: 0, y: 0, z: 0 };
    const probe: number[] = [...x0.slice(0, 3), along.x, along.y, along.z];
    let h: number =
      AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep();
    for (let halving: number = 0; halving < 52; halving++) {
      const whole: number[] =
        AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
          f: still,
          x0: probe,
          start: 0,
          end: h,
          h,
        }).at(h).x;
      const halves: number[] =
        AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
          f: still,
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
    function chunkIndex(t: number): number {
      const index: number = Math.floor(t / span);
      if (t < index * span) return index - 1;
      if (t >= (index + 1) * span) return index + 1;
      return index;
    }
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
        return chunk(chunkIndex(t));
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
      extend(chunks, chunkIndex(end));
      return reader((index: number): Chunk => chunks[index]!, end);
    }
    function unrestricted(
      retained: readonly Chunk[],
    ): IAutoMovieProjectileFlight {
      const last: number = retained.length - 1;
      const seed: Chunk = retained[last]!;
      const flight: IAutoMovieProjectileFlight = reader(
        (index: number): Chunk =>
          index <= last ? retained[index]! : replay(index, last, seed),
      );
      function startSearch(through: number): ISearch {
        // Each search keeps its own extension of the original dense output.
        let extended: Chunk[] | undefined;
        function read(index: number): Chunk {
          return index <= last
            ? retained[index]!
            : extend((extended ??= retained.slice()), index);
        }
        return {
          flight: reader(read, flightTime(through)),
          finish(lastTime: number): IAutoMovieProjectileFlight {
            const end: number = chunkIndex(flightTime(lastTime));
            if (end <= last) return flight;
            read(end);
            return unrestricted(extended!.slice(0, end + 1));
          },
        };
      }
      return Object.defineProperty(flight, START_SEARCH, {
        value: startSearch,
      });
    }
    return unrestricted([launch]);
  }

  interface IUnrestrictedFlight extends IAutoMovieProjectileFlight {
    [START_SEARCH](through: number): ISearch;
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
