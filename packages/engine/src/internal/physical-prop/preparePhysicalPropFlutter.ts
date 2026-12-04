import type {
  IAutoMovieIntegrateMotionTrajectory,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionTrajectoryInterval,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineFilmTolerance } from "../../constants/AutoMovieEngineFilmTolerance";
import { AutoMovieEngineQuaternion as Quaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 as Vector } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEngineMotionTrajectory } from "../../motion/AutoMovieEngineMotionTrajectory";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";
import { refuseKernel } from "../../motion/internal/refuseKernel";
import { AutoMovieEngineGravity } from "../../physics/AutoMovieEngineGravity";
import type { AutoMovieEnginePhysicalProp } from "../../physics/AutoMovieEnginePhysicalProp";
import { AIR_DENSITY } from "../../physics/internal/AIR_DENSITY";
import { preparePhysicalPropFlutterRate } from "./preparePhysicalPropFlutterRate";
import type { IPhysicalPropFlutterAcceleration } from "./IPhysicalPropFlutterAcceleration";

const X: Readonly<IAutoMovieVector3> = { x: 1, y: 0, z: 0 };
const UP: Readonly<IAutoMovieVector3> = { x: 0, y: 1, z: 0 };
const Z: Readonly<IAutoMovieVector3> = { x: 0, y: 0, z: 1 };
const ZERO: Readonly<IAutoMovieVector3> = { x: 0, y: 0, z: 0 };

/** Integrate free fall until the first rectangular cross-section touches ground. */
export function preparePhysicalPropFlutter(
  props: AutoMovieEnginePhysicalProp.IFlutter,
):
  | IAutoMovieMotionPreparationSuccess<AutoMovieEnginePhysicalProp.IFlutterPlan>
  | IAutoMovieEngineRefusal<AutoMovieEnginePhysicalProp.RefusalKind> {
  const { chord, thickness, density, start, ground, wind } = props;
  if (chord <= 0) return refuseKernel("size", "chord", chord, "give a positive chord");
  if (thickness <= 0 || thickness >= chord)
    return refuseKernel(
      "size",
      "thickness",
      thickness,
      "give a positive thickness smaller than the chord",
    );
  if (density <= AIR_DENSITY)
    return refuseKernel("size", "density", density, "give a plate denser than the air");
  const rawSpan: IAutoMovieVector3 = Quaternion.rotateVector(
    props.from.rotation,
    Z,
  );
  const spanTilt: number = Math.asin(Math.min(1, Math.abs(rawSpan.y))) / Quaternion.DEG2RAD;
  if (spanTilt > AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE)
    return refuseKernel(
      "tilt",
      "from.rotation",
      spanTilt,
      "start with the plate's local +Z span horizontal",
      {
        minimum: 0,
        maximum: AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE,
        unit: "deg",
      },
    );
  const span: IAutoMovieVector3 = Vector.normalize(Vector.horizontal(rawSpan));
  const forward: IAutoMovieVector3 = Vector.cross(UP, span);
  const rawChord: IAutoMovieVector3 = Quaternion.rotateVector(
    props.from.rotation,
    X,
  );
  const angle: number = Math.atan2(rawChord.y, Vector.dot(rawChord, forward));
  const origin: IAutoMovieVector3 = { ...props.from.position };
  const height: number = origin.y - ground;
  function clearance(y: number, pitch: number): number {
    return y - (chord * Math.abs(Math.sin(pitch)) + thickness * Math.abs(Math.cos(pitch))) / 2;
  }
  const gap: number = clearance(height, angle);
  if (gap <= 0)
    return refuseKernel("ground", "ground", ground, "start with the plate clear of the ground", {
      maximum: ground + gap,
      unit: "m",
    });
  const alongSpan: number = Vector.dot(props.velocity, span);
  const alongChord: number = Vector.dot(props.velocity, forward);
  const vertical: number = props.velocity.y;
  const spin: number = props.spin * Quaternion.DEG2RAD;
  const yaw: IAutoMovieQuaternion = Quaternion.prepareAxisAngle(UP)(
    Math.atan2(span.x, span.z) / Quaternion.DEG2RAD,
  );
  const pitchFrame: (degrees: number) => IAutoMovieQuaternion = Quaternion.prepareAxisAngle(
    Z,
  );
  function rotation(pitch: number): IAutoMovieQuaternion {
    return Quaternion.multiply(yaw, pitchFrame(pitch / Quaternion.DEG2RAD));
  }
  function position(t: number, x: number, y: number): IAutoMovieVector3 {
    const world: IAutoMovieVector3 = Vector.addScaled(
      Vector.addScaled(origin, forward, x),
      span,
      t * alongSpan,
    );
    world.y = ground + y;
    return world;
  }

  const gravity: number = AutoMovieEngineGravity.STANDARD;
  const weight: number = (density - AIR_DENSITY) * thickness * gravity;
  const terminal: number = Math.sqrt(weight / AIR_DENSITY);
  const rise: number = Math.max(0, vertical);
  const raised: number = height + rise ** 2 / (2 * gravity);
  // A wind callback can support the plate indefinitely. Bound the solve by
  // eight still-air descent estimates, including the initial ballistic rise.
  const horizon: number =
    8 * (rise / gravity + Math.sqrt(2 * raised / gravity) + raised / terminal);
  const referenceSpeed: number = Math.max(
    terminal,
    Math.hypot(alongChord, vertical),
  );
  const step: number = Math.min(
    AutoMovieEngineMotionTrajectory.integrateMotionTrajectoryStep(),
    chord / (20 * referenceSpeed),
    1 / (20 * Math.abs(spin)),
  );
  const acceleration: ReturnType<typeof preparePhysicalPropFlutterRate> =
    preparePhysicalPropFlutterRate(chord, thickness, density);
  const trajectory: IAutoMovieIntegrateMotionTrajectory.ITrajectory =
    AutoMovieEngineMotionTrajectory.integrateMotionTrajectory({
      start: 0,
      end: horizon,
      h: step,
      x0: [0, height, alongChord, vertical, angle, spin],
      events: [
        {
          direction: "falling",
          g: (_t: number, x: readonly number[]): number =>
            clearance(x[1]!, x[4]!),
        },
      ],
      f: (t: number, x: readonly number[]): IAutoMovieIntegrateMotionTrajectory.IRate => {
        const weather: IAutoMovieVector3 =
          wind?.(position(t, x[0]!, x[1]!), start + t) ?? ZERO;
        const rate: IPhysicalPropFlutterAcceleration = acceleration(
          x[2]! - Vector.dot(weather, forward),
          x[3]! - weather.y,
          x[4]!,
          x[5]!,
        );
        return { dx: [x[2]!, x[3]!, rate.x, rate.y, x[5]!, rate.pitch] };
      },
    });
  if (trajectory.stopped === undefined)
    return refuseKernel(
      "interval",
      "wind",
      horizon,
      "use a drop and wind that bring the plate to ground within the solve window",
    );

  const duration: number = trajectory.end;
  const landing: number = start + duration;
  const touch: number[] = trajectory.at(duration).x;
  const rest: IAutoMovieQuaternion = rotation(
    Math.round(touch[4]! / Math.PI) * Math.PI,
  );
  const final: IAutoMovieVector3 = position(duration, touch[0]!, thickness / 2);
  const initial: IAutoMovieQuaternion = rotation(angle);
  const interval: (t: number) => IAutoMovieMotionTrajectoryInterval = trajectory.interval!;
  const spanVelocity: IAutoMovieVector3 = Vector.scale(span, alongSpan);
  function velocity(x: number, y: number): IAutoMovieVector3 {
    const world: IAutoMovieVector3 = Vector.addScaled(spanVelocity, forward, x);
    world.y = y;
    return world;
  }
  return {
    success: true,
    value: {
      start,
      end: landing,
      landing,
      rest: { ...rest },
      regime: readRegime(trajectory, angle),
      instants: [{ time: landing, label: "landing" }],
      at: (t: number): IAutoMovieMotionFrameSample => {
        if (t < start) return hold(origin, initial);
        if (t >= landing) return hold(final, rest);
        const elapsed: number = t - start;
        const x: number[] = trajectory.at(elapsed).x;
        const knot: IAutoMovieMotionTrajectoryInterval = interval(elapsed);
        // Differentiate the retained Hermite velocity. This keeps sampling
        // independent of the wind callback and consistent with the bake.
        const width: number = knot.end - knot.start;
        const u: number = (elapsed - knot.start) / width;
        return {
          transform: {
            position: position(elapsed, x[0]!, x[1]!),
            rotation: rotation(x[4]!),
          },
          velocity: velocity(x[2]!, x[3]!),
          acceleration: Vector.addScaled(
            { x: 0, y: derivative(knot, 3, u, width), z: 0 },
            forward,
            derivative(knot, 2, u, width),
          ),
          angularVelocity: Vector.scale(span, x[5]!),
        };
      },
    },
  };
}

/** Differentiate one component of a fixed-step cubic Hermite state. */
function derivative(
  knot: IAutoMovieMotionTrajectoryInterval,
  index: number,
  u: number,
  width: number,
): number {
  return (6 * u * (1 - u) * (knot.endState[index]! - knot.startState[index]!)) / width +
    (1 - u) * (1 - 3 * u) * knot.first[index]! +
    u * (3 * u - 2) * knot.last[index]!;
}

/** Read visible angular runs rather than infer a regime from material alone. */
function readRegime(
  fall: IAutoMovieIntegrateMotionTrajectory.ITrajectory,
  angle: number,
): AutoMovieEnginePhysicalProp.IFlutterPlan["regime"] {
  let turns: boolean = false;
  let swings: boolean = false;
  let peak: number = angle;
  let pivot: number = angle;
  let direction: number = 0;
  const visible: number = AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Quaternion.DEG2RAD;
  for (const t of fall.times) {
    const pitch: number = fall.at(t).x[4]!;
    if (direction * (pitch - peak) >= 0) {
      if (direction === 0 && Math.abs(pitch - peak) < visible) continue;
      if (direction === 0) direction = Math.sign(pitch - peak);
      peak = pitch;
      if (Math.abs(peak - pivot) >= Math.PI) turns = true;
    } else if (Math.abs(pitch - peak) >= visible) {
      if (Math.abs(peak - pivot) < Math.PI) swings = true;
      direction = -direction;
      pivot = peak;
      peak = pitch;
    }
  }
  if (turns && swings) return "chaotic";
  if (turns) return "tumble";
  if (swings || Math.abs(peak - angle) >= visible) return "flutter";
  return "steady";
}

/** Copy a held frame and its zero rates. */
function hold(
  position: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
): IAutoMovieMotionFrameSample {
  return {
    transform: { position: { ...position }, rotation: { ...rotation } },
    velocity: { ...ZERO },
    acceleration: { ...ZERO },
    angularVelocity: { ...ZERO },
  };
}
