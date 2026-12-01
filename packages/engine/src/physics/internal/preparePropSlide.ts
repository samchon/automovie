import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineFilmTolerance } from "../../constants/AutoMovieEngineFilmTolerance";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineMotionTrajectory } from "../../motion/AutoMovieEngineMotionTrajectory";
import type { IAutoMovieEnginePrepared } from "../../motion/IAutoMovieEnginePrepared";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";
import { refuseKernel } from "../../motion/internal/refuseKernel";
import type { AutoMovieEnginePhysicalProp } from "../AutoMovieEnginePhysicalProp";
import { AutoMovieEngineGravity } from "../AutoMovieEngineGravity";

/*
 * A prop sliding on a plane under gravity and Coulomb friction, integrated
 * once over its interval and read by time.
 *
 * On the plane the prop accelerates by gravity's share along it, `g sin θ`
 * downhill, less the friction `μ g cos θ` against its velocity (JoltPhysics
 * 7f019b7, `Samples/Tests/General/FrictionTest.cpp`, MIT, stages these boxes;
 * its contact solver applies the same Coulomb law). Moving straight down or
 * up the slope, or on level ground, the acceleration is constant along the
 * line of motion; moving across the slope, the friction turns with the
 * velocity, so the state is integrated (classical Runge-Kutta, whose step is
 * exact for constant acceleration) and read by its Hermite knots.
 *
 * Friction above the slope's pull stops the prop; the speed then falls at
 * least `μ g cos θ − g sin θ` a second, which bounds the interval the stop is
 * searched in. The stop is where the velocity's component along the downhill
 * direction (along the start velocity on level ground) reaches zero: moving
 * across or down the slope the velocity turns downhill as it slows, so that
 * component falls to zero; moving straight uphill it rises to zero.
 */
export function preparePropSlide(
  props: AutoMovieEnginePhysicalProp.ISlide,
):
  | IAutoMovieEnginePrepared<AutoMovieEnginePhysicalProp.ISlidePlan>
  | IAutoMovieEngineRefusal<AutoMovieEnginePhysicalProp.RefusalKind> {
  if (props.surface.friction < 0)
    return refuseKernel(
      "surface",
      "surface.friction",
      props.surface.friction,
      "raise the friction to 0",
      { minimum: 0, unit: "" },
    );
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    props.surface.normal,
  );
  const support: number = -AutoMovieEngineVector3.dot(
    AutoMovieEngineGravity.DOWN,
    normal,
  );
  if (support <= 0)
    return refuseKernel(
      "surface",
      "surface.normal",
      normal.y,
      "turn the surface's normal upward so gravity presses the prop on it",
      { minimum: 0, unit: "" },
    );
  // A normal speed that carries the prop off the plane by more than the
  // film's position refinement over the window leaves the surface.
  const across: number = AutoMovieEngineVector3.dot(props.velocity, normal);
  const admitted: number =
    AutoMovieEngineFilmTolerance.REFINEMENT / (props.to - props.start);
  if (Math.abs(across) > admitted)
    return refuseKernel(
      "leaving",
      "velocity",
      across,
      "use a velocity along the surface",
      { minimum: -admitted, maximum: admitted, unit: "m/s" },
    );
  const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    props.velocity,
    normal,
    -across,
  );
  const downhill: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    AutoMovieEngineGravity.DOWN,
    normal,
    support,
  );
  const pull: number = AutoMovieEngineVector3.length(downhill);
  const grip: number = props.surface.friction * support;
  const speed: number = AutoMovieEngineVector3.length(velocity);
  const position: IAutoMovieVector3 = props.from.position;
  if (speed === 0 && pull <= grip)
    return {
      success: true,
      value: held(props, position, props.start),
    };
  const stops: boolean = grip > pull;
  const reference: IAutoMovieVector3 = pull > 0 ? downhill : velocity;
  const uphill: boolean =
    pull > 0 &&
    AutoMovieEngineVector3.dot(velocity, downhill) < 0 &&
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.cross(velocity, downhill),
    ) === 0;
  function rate(
    _t: number,
    x: readonly number[],
  ): IAutoMovieIntegrateMotionTrajectory.IRate {
    const moving: number = Math.hypot(x[3]!, x[4]!, x[5]!);
    // From rest the prop starts down the slope, pulled by what friction
    // leaves of gravity.
    const share: number = moving > 0 ? grip / moving : 0;
    const start: number = moving > 0 ? 1 : pull > grip ? 1 - grip / pull : 0;
    return {
      dx: [
        x[3]!,
        x[4]!,
        x[5]!,
        downhill.x * start - share * x[3]!,
        downhill.y * start - share * x[4]!,
        downhill.z * start - share * x[5]!,
      ],
    };
  }
  const trajectory: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
    AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
      f: rate,
      x0: [
        position.x,
        position.y,
        position.z,
        velocity.x,
        velocity.y,
        velocity.z,
      ],
      t0: props.start,
      t1: stops
        ? Math.max(props.to, props.start + speed / (grip - pull))
        : props.to,
      events: stops
        ? [
            {
              g: (_t: number, x: readonly number[]): number =>
                x[3]! * reference.x +
                x[4]! * reference.y +
                x[5]! * reference.z,
              direction: uphill ? "rising" : "falling",
            },
          ]
        : [],
    });
  const rest: number = stops ? trajectory.t1 : Infinity;
  const end: IAutoMovieVector3 = vector(trajectory.at(trajectory.t1).x, 0);
  const instants: IAutoMovieMotionTrajectory.IPlanInstant[] = stops
    ? [{ seconds: rest, label: "rest" }]
    : [];
  return {
    success: true,
    value: {
      from: props.start,
      to: trajectory.t1,
      instants,
      rest,
      at: (seconds: number): IAutoMovieMotionFrameSample => {
        if (seconds <= props.start || seconds >= trajectory.t1)
          return still(props, seconds <= props.start ? position : end);
        const x: number[] = trajectory.at(seconds).x;
        const dx: readonly number[] = rate(seconds, x).dx;
        return {
          transform: {
            position: vector(x, 0),
            rotation: { ...props.from.rotation },
          },
          velocity: vector(x, 3),
          angularVelocity: { x: 0, y: 0, z: 0 },
          acceleration: vector(dx, 3),
        };
      },
    },
  };
}

/*
 * A slide that never moves: the prop rests where it starts.
 */
function held(
  props: AutoMovieEnginePhysicalProp.ISlide,
  position: IAutoMovieVector3,
  rest: number,
): AutoMovieEnginePhysicalProp.ISlidePlan {
  return {
    from: props.start,
    to: rest,
    instants: [{ seconds: rest, label: "rest" }],
    rest,
    at: (): IAutoMovieMotionFrameSample => still(props, position),
  };
}

/*
 * The prop at rest at a position, its attitude held.
 */
function still(
  props: AutoMovieEnginePhysicalProp.ISlide,
  position: IAutoMovieVector3,
): IAutoMovieMotionFrameSample {
  return {
    transform: {
      position: { ...position },
      rotation: { ...props.from.rotation },
    },
    velocity: { x: 0, y: 0, z: 0 },
    angularVelocity: { x: 0, y: 0, z: 0 },
    acceleration: { x: 0, y: 0, z: 0 },
  };
}

/*
 * Three packed components from an offset.
 */
function vector(
  values: readonly number[],
  offset: number,
): IAutoMovieVector3 {
  return {
    x: values[offset]!,
    y: values[offset + 1]!,
    z: values[offset + 2]!,
  };
}
