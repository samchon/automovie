import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineFilmTolerance } from "../../constants/AutoMovieEngineFilmTolerance";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineMotionTrajectory } from "../../motion/AutoMovieEngineMotionTrajectory";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";
import { refuseKernel } from "../motion-validation/refuseKernel";
import { AutoMovieEngineGravity } from "../../physics/AutoMovieEngineGravity";
import type { AutoMovieEnginePhysicalProp } from "../../physics/AutoMovieEnginePhysicalProp";

/** Admit, plan and hold a prop's translation on its support plane. */
export function preparePhysicalPropSlide(
  props: AutoMovieEnginePhysicalProp.ISlide,
):
  | IAutoMovieMotionPreparationSuccess<AutoMovieEnginePhysicalProp.ISlidePlan>
  | IAutoMovieEngineRefusal<AutoMovieEnginePhysicalProp.RefusalKind> {
  const { surface, start, end, from } = props;
  if (end <= start)
    return refuseKernel(
      "interval",
      "end",
      end,
      "give an end second after the start",
    );
  if (surface.friction < 0)
    return refuseKernel(
      "surface",
      "surface.friction",
      surface.friction,
      "raise the friction to 0",
      { minimum: 0, unit: "" },
    );
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    surface.normal,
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
  const requestedDuration: number = end - start;
  const across: number = AutoMovieEngineVector3.dot(props.velocity, normal);
  const admitted: number =
    AutoMovieEngineFilmTolerance.REFINEMENT / requestedDuration;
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
  const position: IAutoMovieVector3 = { ...from.position };
  const rotation: IAutoMovieQuaternion = { ...from.rotation };
  const still: ReturnType<typeof prepareStill> = prepareStill(rotation);
  const initial: () => IAutoMovieMotionFrameSample = still(position);
  // The horizontal projection of the normal points downhill. Constructing
  // its vertical component from sin(theta) avoids subtracting nearly equal
  // gravity components on a shallow grade.
  const sine: number = Math.hypot(normal.x, normal.z);
  const pull: number = AutoMovieEngineGravity.STANDARD * sine;
  const grip: number = surface.friction * support;
  // Compute balance from the authored grade. Separately rounded gravity
  // components can turn an exactly balanced slope into a slow drift.
  const grade: number =
    Math.hypot(surface.normal.x, surface.normal.z) / surface.normal.y;
  const braking: number =
    grade === Infinity ? grip - pull : support * (surface.friction - grade);
  const downhill: IAutoMovieVector3 = {
    x: support * normal.x,
    y: -pull * sine,
    z: support * normal.z,
  };
  const speed: number = AutoMovieEngineVector3.length(velocity);
  if ((speed === 0 && braking >= 0) || grip === Infinity)
    return slideAtRest(start, initial);

  let stopAfter: number = Infinity;
  let turnAfter: number | undefined;
  let interval: AutoMovieEnginePhysicalProp.ISlidePlan["interval"];
  let movingDuration: number = requestedDuration;
  let moving: ISlideSegment;
  // A cross-slope component is horizontal and perpendicular to the normal.
  // The determinant is invariant under the normal projection of velocity.
  // Use the unit normal so an authored scale cannot overflow both products.
  const straight: boolean =
    props.velocity.x * normal.z === props.velocity.z * normal.x;
  if (grip === 0) {
    moving = prepareParabola(0, position, velocity, downhill, rotation);
    if (straight && AutoMovieEngineVector3.dot(velocity, downhill) < 0) {
      const turn: number = speed / pull;
      if (turn <= movingDuration && turn < Infinity) turnAfter = turn;
    }
  } else if (straight || speed === 0) {
    const uphill: boolean =
      AutoMovieEngineVector3.dot(velocity, downhill) < 0;
    const change: number = uphill ? -pull - grip : -braking;
    const direction: IAutoMovieVector3 =
      speed === 0
        ? AutoMovieEngineVector3.normalize(downhill)
        : {
            x: velocity.x / speed,
            y: velocity.y / speed,
            z: velocity.z / speed,
          };
    const acceleration: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      direction,
      change,
    );
    moving = prepareParabola(
      0,
      position,
      velocity,
      acceleration,
      rotation,
    );
    if (change < 0) {
      const turn: number = speed / -change;
      if (braking >= 0 && turn < Infinity) {
        stopAfter = turn;
        movingDuration = turn;
      } else if (turn <= movingDuration && turn < Infinity) {
        // The uphill velocity reaches zero. Gravity overcomes static
        // friction, so the second parabola starts downhill at zero speed.
        turnAfter = turn;
        const ascend: ISlideSegment = moving;
        const descend: ISlideSegment = prepareParabola(
          turn,
          ascend.position(turn),
          { x: 0, y: 0, z: 0 },
          AutoMovieEngineVector3.scale(direction, braking),
          rotation,
        );
        const segment = (t: number): ISlideSegment =>
          t < turn ? ascend : descend;
        moving = {
          position: (t: number): IAutoMovieVector3 => segment(t).position(t),
          at: (t: number): IAutoMovieMotionFrameSample => segment(t).at(t),
        };
      }
    }
  } else {
    // Equation (20) in arXiv:1106.2247v1 gives an elapsed stop second.
    // Compute it directly so the solve never has to detect zero speed.
    if (braking > 0) {
      stopAfter =
        (speed + AutoMovieEngineVector3.dot(downhill, velocity) / grip) /
        (braking * (1 + pull / grip));
      if (stopAfter < Infinity) movingDuration = stopAfter;
    }
    if (movingDuration === 0) return slideAtRest(start, initial);
    const rate: ReturnType<typeof prepareSlideRate> = prepareSlideRate(
      downhill,
      grip,
    );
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
        start: 0,
        end: movingDuration,
      });
    interval = trajectory.interval;
    moving = {
      position: (t: number): IAutoMovieVector3 => place(trajectory.at(t).x),
      at: (t: number): IAutoMovieMotionFrameSample => {
        const x: number[] = trajectory.at(t).x;
        return {
          transform: { position: place(x), rotation: { ...rotation } },
          velocity: motion(x),
          angularVelocity: { x: 0, y: 0, z: 0 },
          acceleration: motion(rate(t, x).dx),
        };
      },
    };
  }

  const settled: boolean = stopAfter < Infinity;
  const last: number = settled ? start + stopAfter : end;
  const final: () => IAutoMovieMotionFrameSample = still(
    moving.position(movingDuration),
  );
  const instants: IAutoMovieMotionTrajectory.IPlanInstant[] =
    settled ? [{ time: last, label: "rest" }] : [];
  return {
    success: true,
    value: {
      start,
      end: last,
      rest: settled ? last : Infinity,
      ...(turnAfter === undefined ? {} : { turn: start + turnAfter }),
      ...(interval === undefined ? {} : { interval }),
      instants,
      at: (t: number): IAutoMovieMotionFrameSample => {
        if (t <= start) return initial();
        if (t >= last) return final();
        return moving.at(t - start);
      },
    },
  };
}

/** Read a moving segment by elapsed seconds on the slide clock. */
interface ISlideSegment {
  position: (t: number) => IAutoMovieVector3;
  at: (t: number) => IAutoMovieMotionFrameSample;
}

/** Prepare the fixed coefficients of a constant-acceleration segment. */
function prepareParabola(
  start: number,
  position: IAutoMovieVector3,
  velocity: IAutoMovieVector3,
  acceleration: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): ISlideSegment {
  const half: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    acceleration,
    0.5,
  );
  const positionAt = (seconds: number): IAutoMovieVector3 =>
    AutoMovieEngineVector3.addScaled(
      position,
      AutoMovieEngineVector3.addScaled(velocity, half, seconds),
      seconds,
    );
  return {
    position: (t: number): IAutoMovieVector3 => positionAt(t - start),
    at: (t: number): IAutoMovieMotionFrameSample => {
      const seconds: number = t - start;
      return {
        transform: {
          position: positionAt(seconds),
          rotation: { ...rotation },
        },
        velocity: AutoMovieEngineVector3.addScaled(
          velocity,
          acceleration,
          seconds,
        ),
        angularVelocity: { x: 0, y: 0, z: 0 },
        acceleration: { ...acceleration },
      };
    },
  };
}

/** Hold a position at the prepared attitude. */
function prepareStill(
  rotation: IAutoMovieQuaternion,
): (position: IAutoMovieVector3) => () => IAutoMovieMotionFrameSample {
  return (position: IAutoMovieVector3): (() => IAutoMovieMotionFrameSample) =>
    (): IAutoMovieMotionFrameSample => ({
      transform: { position: { ...position }, rotation: { ...rotation } },
      velocity: { x: 0, y: 0, z: 0 },
      angularVelocity: { x: 0, y: 0, z: 0 },
      acceleration: { x: 0, y: 0, z: 0 },
    });
}

/** End a slide that holds its release frame. */
function slideAtRest(
  start: number,
  at: () => IAutoMovieMotionFrameSample,
): IAutoMovieMotionPreparationSuccess<AutoMovieEnginePhysicalProp.ISlidePlan> {
  return {
    success: true,
    value: {
      start,
      end: start,
      instants: [{ time: start, label: "rest" }],
      rest: start,
      at,
    },
  };
}

/** Apply the slope's pull and oppose the transverse slide's velocity. */
function prepareSlideRate(
  downhill: IAutoMovieVector3,
  grip: number,
): (
  t: number,
  x: readonly number[],
) => IAutoMovieIntegrateMotionTrajectory.IRate {
  return (
    _t: number,
    x: readonly number[],
  ): IAutoMovieIntegrateMotionTrajectory.IRate => {
    const speed: number = Math.hypot(x[3]!, x[4]!, x[5]!);
    const divisor: number = speed === 0 ? 1 : speed;
    return {
      dx: [
        x[3]!,
        x[4]!,
        x[5]!,
        downhill.x - grip * (x[3]! / divisor),
        downhill.y - grip * (x[4]! / divisor),
        downhill.z - grip * (x[5]! / divisor),
      ],
    };
  };
}

/**
 * Prepare an offset for the three packed components from it.
 */
function prepareVector(
  offset: number,
): (values: readonly number[]) => IAutoMovieVector3 {
  return (values: readonly number[]): IAutoMovieVector3 => ({
    x: values[offset]!,
    y: values[offset + 1]!,
    z: values[offset + 2]!,
  });
}

/**
 * The place of a packed place and velocity.
 */
const place: (values: readonly number[]) => IAutoMovieVector3 =
  prepareVector(0);

/**
 * Its velocity.
 */
const motion: (values: readonly number[]) => IAutoMovieVector3 =
  prepareVector(3);
