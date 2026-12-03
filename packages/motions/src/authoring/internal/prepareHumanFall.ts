import {
  AutoMovieEngineAir,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineGravity,
  AutoMovieEngineMath,
  AutoMovieEngineMotionTrajectory,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanFlightFallen,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { AutoMovieMotionHumanFrame } from "../AutoMovieMotionHumanFrame";

export namespace prepareHumanFall {
  /** A measured fall and its prepared reader on the exit clock. */
  export interface IHumanFallPath {
    measure: IAutoMovieMotionHumanFlightFallen;
    inflated?: number;
    at: IDescent["at"];
  }

  /** Bind the air, exit and landing geometry, then prepare each drag interval. */
  export function prepare(
    context: IAutoMovieMotionHumanActionContext,
    props: IAutoMovieMotionHumanFlight.IMeasureFall,
    origin: IAutoMovieVector3,
    start: number,
  ): IHumanFallPath {
    const { canopy, drag, land } = props;
    const positive: typeof AutoMovieMotionHumanRefusal.Bound.above =
      AutoMovieMotionHumanRefusal.Bound.above;
    positive("drag", drag, 0, "m²");
    if (canopy !== undefined) {
      positive("canopy.height", canopy.height, 0, "m");
      positive("canopy.drag", canopy.drag, 0, "m²");
      positive("canopy.inflation", canopy.inflation, 0, "s");
    }
    const target: IAutoMovieVector3 | undefined =
      land === undefined
        ? undefined
        : AutoMovieMotionHumanFrame.prepareAt(context, { target: land })(start)
            .position;
    const ground: number = target?.y ?? 0;
    const drop: number = origin.y - ground;
    if (drop <= 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "reach",
        axis: "land",
        value: ground,
        reason: `the landing height ${ground} m is at or above the exit at ${origin.y} m`,
        fix: "place the exit above the landing",
      });
    if (canopy !== undefined && canopy.height >= drop)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "canopy.height",
        value: canopy.height,
        feasible: { kind: "range", minimum: 0, maximum: drop, open: "both", unit: "m" },
        reason: `the canopy opens at ${canopy.height} m above the landing, but the exit is only ${drop} m above it`,
        fix: "open the canopy below the exit",
      });

    const factor: number =
      AutoMovieEngineAir.DENSITY / (2 * context.body.massModel.mass);
    const k: number = factor * drag;
    const terminal: number = Math.sqrt(GRAVITY / k);
    const launch: IState = {
      position: { ...origin },
      velocity: props.velocity === undefined ? ZERO : { ...props.velocity },
    };
    const descent: IDescent = prepareDescent(
      launch,
      k,
      drop - (canopy?.height ?? 0),
    );
    const open: number = descent.end;
    let end: number = open;
    let inflated: number | undefined;
    let at: IDescent["at"] = descent.at;
    if (canopy !== undefined) {
      const opening: IState = descent.at(open);
      const openK: number = factor * canopy.drag;
      // Schulte and Moore, NASA CPAS (2011), eq. 2: interpolate drag area over the
      // fill time as a power of elapsed fraction. Use one stage with exponent
      // one and no overinflation. RocketPy 9bd6ad3 supplies the height trigger
      // and Cd A interface, but applies its full drag after a delay.
      // https://ntrs.nasa.gov/citations/20110011157
      const fillEnd: number = Math.min(
        canopy.inflation,
        crossingLimit(
          opening,
          Math.min(k, openK),
          Math.max(k, openK),
          canopy.height,
        ),
      );
      const fill: IDescent["at"] =
        k === openK && opening.velocity.x === 0 && opening.velocity.z === 0
          ? prepareVertical(opening, k, canopy.height).at
          : prepareDragInterval(
              opening,
              fillEnd,
              (t: number): number => k + (openK - k) * (t / canopy.inflation),
            );
      const full: IState = fill(fillEnd);
      if (fillEnd < canopy.inflation || full.position.y <= ground)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter",
          axis: "canopy.height",
          value: canopy.height,
          reason: `the drop from ${canopy.height} m reaches the landing before the canopy finishes inflating in ${canopy.inflation} s`,
          fix: "open higher or shorten the inflation time",
        });
      const until: number = open + fillEnd;
      const under: IDescent = prepareDescent(
        full,
        openK,
        full.position.y - ground,
      );
      inflated = until;
      end = until + under.end;
      at = (t: number): IState => {
        if (t < open) return descent.at(t);
        return t < until ? fill(t - open) : under.at(t - until);
      };
    }

    const arrived: IState = at(end);
    if (target !== undefined) {
      const miss: number = AutoMovieEngineVector3.distance(
        arrived.position,
        target,
      );
      if (miss > AutoMovieEngineFilmTolerance.SITE)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "land",
          value: miss,
          reason: `the descent misses the landing target by ${miss.toFixed(3)} m`,
          fix: "put the landing on the descent path or change the exit velocity",
        });
    }
    return {
      measure: {
        success: true,
        open,
        land: end,
        terminal,
        speed: AutoMovieEngineVector3.length(arrived.velocity),
      },
      ...(inflated === undefined ? {} : { inflated }),
      at,
    };
  }

  interface IState {
    position: IAutoMovieVector3;
    velocity: IAutoMovieVector3;
  }

  interface IDescent {
    end: number;
    at: (t: number) => IState;
  }

  /** A constant drag leg to a plane the given drop below its origin. */
  function prepareDescent(launch: IState, k: number, drop: number): IDescent {
    if (launch.velocity.x === 0 && launch.velocity.z === 0)
      return prepareVertical(launch, k, drop);
    const upper: number = crossingLimit(launch, k, k, drop);
    const at: IDescent["at"] = prepareDragInterval(
      launch,
      upper,
      (): number => k,
    );
    // The flight can have an apex, but starts above this plane and crosses it
    // only once. Budget the crossing as distance divided by a speed bound.
    const fastest: number = Math.max(
      AutoMovieEngineVector3.length(launch.velocity),
      Math.sqrt(GRAVITY / k),
    );
    const end: number = AutoMovieEngineMath.bracketedRoot(
      (t: number): number => (at(t).position.y - launch.position.y) + drop,
      0,
      upper,
      AutoMovieEngineFilmTolerance.REFINEMENT / (10 * fastest),
    );
    return { end, at };
  }

  /** The vertical quadratic-drag solution, including an upward release. */
  function prepareVertical(launch: IState, k: number, drop: number): IDescent {
    // NASA Glenn, Flight Equations with Drag. The descent solves w' = g - kw².
    // For s = √(gk)t and r = w0 / vt, exp(k drop) = cosh(s) + r sinh(s).
    // Taking exp(s) as the unknown makes the plane crossing a quadratic.
    // https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/flight-equations-with-drag/
    const terminal: number = Math.sqrt(GRAVITY / k);
    const frequency: number = GRAVITY / terminal;
    const initial: number = -launch.velocity.y / terminal;
    const r: number = Math.max(0, initial);
    const angle: number = Math.atan(Math.max(0, -initial));
    const apex: number = angle / frequency;
    // On ascent, drag and gravity both point down: w' = g + kw².
    const rise: number =
      initial < 0 ? Math.log1p(initial * initial) / (2 * k) : 0;
    const depth: number = (drop + rise) * k;
    let elapsed: number;
    if (depth < 1) {
      const m: number = Math.expm1(2 * depth);
      const increase: number = m / (Math.sqrt(r * r + m) + r);
      elapsed = Math.log1p((Math.expm1(depth) + increase) / (1 + r));
    } else {
      const root: number = Math.hypot(
        Math.sqrt(-Math.expm1(-2 * depth)),
        r * Math.exp(-depth),
      );
      elapsed = depth + Math.log((1 + root) / (1 + r));
    }
    const at: IDescent["at"] = (t: number): IState => {
      let y: number;
      let vy: number;
      if (t < apex) {
        const v: number = Math.tan(angle - frequency * t);
        y = rise - Math.log1p(v * v) / (2 * k);
        vy = terminal * v;
      } else {
        const s: number = frequency * (t - apex);
        const u: number = Math.tanh(s);
        const l: number =
          s < 1
            ? Math.log1p(2 * Math.sinh(s / 2) ** 2 + r * Math.sinh(s))
            : s + Math.log1p((Math.expm1(-2 * s) * (1 - r)) / 2);
        y = rise - l / k;
        vy = -terminal * ((r + u) / (1 + r * u));
      }
      return {
        position: { ...launch.position, y: launch.position.y + y },
        velocity: { x: 0, y: vy, z: 0 },
      };
    };
    return { end: apex + elapsed / frequency, at };
  }

  /** Upper time bound for a fall with drag between the two factors. */
  function crossingLimit(launch: IState, lowK: number, highK: number, drop: number): number {
    const up: number = Math.max(0, launch.velocity.y);
    const fastest: number = Math.max(
      AutoMovieEngineVector3.length(launch.velocity),
      Math.sqrt(GRAVITY / lowK),
    );
    const depth: number = drop + up * up / (2 * GRAVITY);
    // Below this downward speed, vertical acceleration is at least g/2. Once
    // reached, the same bound prevents the speed from dropping back through it.
    const down: number = Math.min(
      Math.sqrt(depth * GRAVITY),
      GRAVITY / (2 * highK * fastest),
    );
    return (up + 2 * down) / GRAVITY + depth / down;
  }

  /** Integrate changing drag or a velocity that is off the vertical. */
  function prepareDragInterval(
    launch: IState,
    end: number,
    drag: (t: number) => number,
  ): IDescent["at"] {
    const { x, y, z } = launch.velocity;
    const trajectory: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
      AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
        start: 0,
        end,
        x0: [0, 0, 0, x, y, z],
        tolerance: {
          relative: 0,
          absolute: AutoMovieEngineFilmTolerance.REFINEMENT / 100,
        },
        f: (t: number, state: readonly number[]): IAutoMovieIntegrateMotionTrajectory.IRate => {
          const vx: number = state[3]!;
          const vy: number = state[4]!;
          const vz: number = state[5]!;
          const scale: number = drag(t) * Math.hypot(vx, vy, vz);
          return {
            dx: [vx, vy, vz, -scale * vx, -GRAVITY - scale * vy, -scale * vz],
          };
        },
      });
    return (t: number): IState => {
      const a: readonly number[] = trajectory.at(t).x;
      return {
        position: {
          x: launch.position.x + a[0]!,
          y: launch.position.y + a[1]!,
          z: launch.position.z + a[2]!,
        },
        velocity: { x: a[3]!, y: a[4]!, z: a[5]! },
      };
    };
  }

  const GRAVITY: number = AutoMovieEngineGravity.STANDARD;
  const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
}
