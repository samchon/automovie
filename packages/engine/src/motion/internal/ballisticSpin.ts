import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineCurve } from "../../geometry/AutoMovieEngineCurve";
import { AutoMovieEngineKeyframeSearch } from "../../math/AutoMovieEngineKeyframeSearch";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineAir } from "../../physics/AutoMovieEngineAir";
import type { AutoMovieEngineMotionBallistic } from "../AutoMovieEngineMotionBallistic";
import { AutoMovieEngineMotionTrajectory } from "../AutoMovieEngineMotionTrajectory";

interface ISpinPlane {
  readonly point: IAutoMovieVector3;
  readonly normal: IAutoMovieVector3;
}

interface IMagnusStep {
  readonly start: number;
  readonly width: number;
  readonly origin: IAutoMovieVector3;
  readonly velocity: IAutoMovieVector3;
  readonly terminal: AutoMovieEngineMotionBallistic.IState;
  readonly quadratic: IAutoMovieVector3;
  readonly cubic: IAutoMovieVector3;
}

interface IMagnusLeg {
  readonly hit: number;
  readonly plane: number;
  state(t: number): AutoMovieEngineMotionBallistic.IState;
}

interface IMagnusLegInput {
  readonly origin: IAutoMovieVector3;
  readonly velocity: IAutoMovieVector3;
  readonly gravity: IAutoMovieVector3;
  readonly liftRate: IAutoMovieVector3;
  readonly turnRate: number;
  readonly spinAt: (t: number) => IAutoMovieVector3;
  readonly halflife: number;
  readonly radius: number;
  readonly span: number;
  readonly planes: readonly ISpinPlane[];
}

export namespace ballisticSpin {
  /** Prepare the sphere's Magnus force per unit mass and cross product. */
  export function ballisticMagnusFactor(
    spin: AutoMovieEngineMotionBallistic.ISpin,
    radius: number,
  ): number {
    const magnus: number = spin.magnus ?? 1;
    const density: number = spin.density ?? AutoMovieEngineAir.DENSITY;
    if (radius === 0 || magnus === 0 || density === 0) return 0;
    // MuJoCo da8449a, engine_passive.c, mj_viscousForces (Apache-2.0).
    // The spherical ellipsoid has volume 4πr³/3 and no Kutta lift.
    return (magnus * density * ((4 / 3) * Math.PI * radius ** 3)) / spin.mass;
  }

  /** Read the angular velocity of one aerial leg by elapsed seconds. */
  export function prepareBallisticSpin(
    angular: IAutoMovieVector3,
    halflife: number,
  ): (t: number) => IAutoMovieVector3 {
    if (halflife === Infinity) return (): IAutoMovieVector3 => ({ ...angular });
    return (t: number): IAutoMovieVector3 =>
      AutoMovieEngineVector3.scale(angular, 2 ** (-t / halflife));
  }

  /** Bake the curved part of a ball flight through its first plane entry. */
  export function prepareMagnusLeg(input: IMagnusLegInput): IMagnusLeg {
    const {
      gravity,
      radius,
      span,
      planes,
      liftRate,
      turnRate,
      halflife,
      spinAt,
    }: IMagnusLegInput = input;
    if (!(Math.max(span, turnRate) < Infinity))
      throw new RangeError("Use a representable lift over a finite flight span.");
    const h: number =
      AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep();
    const steps: IMagnusStep[] = [];
    let state: AutoMovieEngineMotionBallistic.IState = {
      position: input.origin,
      velocity: input.velocity,
    };
    let hit: number = Infinity;
    let plane: number = -1;
    function f(
      t: number,
      x: readonly number[],
    ): IAutoMovieIntegrateMotionTrajectory.IRate {
      const velocity: IAutoMovieVector3 = { x: x[3]!, y: x[4]!, z: x[5]! };
      const acceleration: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
        gravity,
        AutoMovieEngineVector3.cross(liftRate, velocity),
        2 ** (-t / halflife),
      );
      return {
        dx: [
          velocity.x,
          velocity.y,
          velocity.z,
          acceleration.x,
          acceleration.y,
          acceleration.z,
        ],
      };
    }
    for (let start: number = 0; start < span && plane < 0;) {
      // Resolve the turning scale as well as fast spin decay. After 32 half-lives
      // its remaining angular impulse is below 2^-32 of the initial impulse.
      const phaseRate: number = turnRate * 2 ** (-start / halflife);
      const decayStep: number = start < 32 * halflife ? halflife / 8 : Infinity;
      const end: number = Math.min(
        span,
        start + Math.min(h, 0.025 / phaseRate, decayStep),
      );
      if (!(end > start))
        throw new RangeError("Magnus flight step must advance time.");
      const width: number = end - start;
      const { position: p, velocity: v }: AutoMovieEngineMotionBallistic.IState =
        state;
      const x: number[] =
        AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
          f,
          x0: [p.x, p.y, p.z, v.x, v.y, v.z],
          start,
          end,
          h: width,
        }).at(end).x;
      const next: AutoMovieEngineMotionBallistic.IState = {
        position: { x: x[0]!, y: x[1]!, z: x[2]! },
        velocity: { x: x[3]!, y: x[4]!, z: x[5]! },
      };
      const step: IMagnusStep = prepareStep(start, width, state, next);
      steps.push(step);
      for (const [index, surface] of planes.entries()) {
        const root: number = firstEntry(step, surface, radius);
        if (root < hit) {
          hit = root;
          plane = index;
        }
      }
      state = next;
      start = end;
    }
    const firstAfter: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        steps.length,
        (i: number): number => steps[i]!.start,
      );
    return {
      hit,
      plane,
      state: (t: number): AutoMovieEngineMotionBallistic.IState => {
        const elapsed: number = Math.min(t, hit);
        const step: IMagnusStep = steps[Math.max(0, firstAfter(elapsed) - 1)]!;
        return { ...readStep(step, elapsed), angular: spinAt(elapsed) };
      },
    };
  }
}

/** Prepare the position Hermite and its derivative from the same two knots. */
function prepareStep(
  start: number,
  width: number,
  first: AutoMovieEngineMotionBallistic.IState,
  last: AutoMovieEngineMotionBallistic.IState,
): IMagnusStep {
  const slope: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.subtract(last.position, first.position),
    1 / width,
  );
  const cubic: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    AutoMovieEngineVector3.add(first.velocity, last.velocity),
    AutoMovieEngineVector3.scale(slope, 2),
  );
  return {
    start,
    width,
    origin: first.position,
    velocity: first.velocity,
    terminal: last,
    cubic,
    quadratic: AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.subtract(slope, first.velocity),
      cubic,
    ),
  };
}

/** Read an owned position and its rate on the retained step. */
function readStep(
  step: IMagnusStep,
  time: number,
): AutoMovieEngineMotionBallistic.IState {
  const t: number = time - step.start;
  if (t <= 0)
    return { position: { ...step.origin }, velocity: { ...step.velocity } };
  if (t >= step.width)
    return {
      position: { ...step.terminal.position },
      velocity: { ...step.terminal.velocity },
    };
  const u: number = t / step.width;
  const slope: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    step.quadratic,
    step.cubic,
    u,
  );
  return {
    position: AutoMovieEngineVector3.addScaled(
      step.origin,
      AutoMovieEngineVector3.addScaled(step.velocity, slope, u),
      t,
    ),
    velocity: AutoMovieEngineVector3.addScaled(
      AutoMovieEngineVector3.addScaled(step.velocity, slope, 2 * u),
      step.cubic,
      u * u,
    ),
  };
}

/** Find the first falling root of the step's sphere-plane clearance. */
function firstEntry(
  step: IMagnusStep,
  plane: ISpinPlane,
  radius: number,
): number {
  const before: number = AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(step.origin, plane.point),
    plane.normal,
  ) - radius;
  const after: number = AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(step.terminal.position, plane.point),
    plane.normal,
  ) - radius;
  // Project the four Bézier controls of the position Hermite onto the plane.
  const controls: readonly number[] = [
    before,
    before + (step.width / 3) * AutoMovieEngineVector3.dot(step.velocity, plane.normal),
    after - (step.width / 3) * AutoMovieEngineVector3.dot(step.terminal.velocity, plane.normal),
    after,
  ];
  if (
    controls.every((v: number): boolean => v > 0) ||
    controls.every((v: number): boolean => v < 0)
  )
    return Infinity;
  for (const u of AutoMovieEngineCurve.rootsCubicBernstein64(controls)) {
    const time: number = step.start + step.width * u;
    if (
      time > 1e-12 &&
      AutoMovieEngineVector3.dot(readStep(step, time).velocity, plane.normal) < 0
    )
      return time;
  }
  return Infinity;
}
