import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionPreparationSuccess,
  IAutoMovieMotionTrajectory,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineFilmTolerance } from "../../constants/AutoMovieEngineFilmTolerance";
import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion as Quaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 as Vector } from "../../math/AutoMovieEngineVector3";
import type { IAutoMovieEngineRefusal } from "../../motion/IAutoMovieEngineRefusal";
import { refuseKernel } from "../../motion/internal/refuseKernel";
import { AutoMovieEngineGravity } from "../../physics/AutoMovieEngineGravity";
import type { AutoMovieEnginePhysicalProp } from "../../physics/AutoMovieEnginePhysicalProp";
import { preparePhysicalPropRollPhase } from "./preparePhysicalPropRollPhase";
import { physicalPropRollStop } from "./physicalPropRollStop";

const ZERO: Readonly<IAutoMovieVector3> = { x: 0, y: 0, z: 0 };

/** Prepare the contact impulse, rolling resistance and the prop's film clock. */
export function preparePhysicalPropRoll(
  props: AutoMovieEnginePhysicalProp.IRoll,
):
  | IAutoMovieMotionPreparationSuccess<AutoMovieEnginePhysicalProp.IRollPlan>
  | IAutoMovieEngineRefusal<AutoMovieEnginePhysicalProp.RefusalKind> {
  const { radius, gyration, surface, start, end } = props;
  if (radius <= 0)
    return refuseKernel("size", "radius", radius, "give a positive radius");
  if (gyration <= 0)
    return refuseKernel("size", "gyration", gyration, "give a positive gyration");
  if (end <= start)
    return refuseKernel("interval", "end", end, "give an end second after the start");
  if (surface.friction < 0)
    return refuseKernel("surface", "surface.friction", surface.friction, "give a nonnegative friction");
  if (surface.resistance < 0)
    return refuseKernel("surface", "surface.resistance", surface.resistance, "give a nonnegative rolling resistance");
  const normal: IAutoMovieVector3 = Vector.normalize(surface.normal);
  if (normal.y <= 0)
    return refuseKernel("surface", "surface.normal", normal.y, "use a plane with upward support");
  const support: number = AutoMovieEngineGravity.STANDARD * normal.y;
  const gap: number = Vector.dot(Vector.subtract(props.from.position, surface.point), normal) - radius;
  const tolerance: number = AutoMovieEngineFilmTolerance.REFINEMENT;
  if (Math.abs(gap) > tolerance)
    return refuseKernel("apart", "from", gap, "place the centre one radius above the plane", {
      minimum: -tolerance,
      maximum: tolerance,
      unit: "m",
    });
  const horizon: number = end - start;
  const normalSpeed: number = Vector.dot(props.velocity, normal);
  if (Math.abs(normalSpeed) > tolerance / horizon)
    return refuseKernel("leaving", "velocity", normalSpeed, "use a velocity along the plane", {
      minimum: -tolerance / horizon,
      maximum: tolerance / horizon,
      unit: "m/s",
    });
  let velocity: IAutoMovieVector3 = Vector.addScaled(
    props.velocity,
    normal,
    -normalSpeed,
  );
  let rotation: IAutoMovieQuaternion = { ...props.from.rotation };
  let lateralPull: number = 0;
  let pull: IAutoMovieVector3 = {
    x: support * normal.x,
    y: -AutoMovieEngineGravity.STANDARD * (normal.x ** 2 + normal.z ** 2),
    z: support * normal.z,
  };
  let spin: IAutoMovieVector3 = props.spin
    ? { ...props.spin }
    : Vector.scale(Vector.cross(normal, velocity), 1 / radius);
  if (props.axis !== undefined) {
    const axle: IAutoMovieVector3 = Quaternion.rotateVector(
      props.from.rotation,
      Vector.normalize(props.axis),
    );
    const elevation: number = Math.asin(Math.min(1, Math.abs(Vector.dot(axle, normal)))) / Quaternion.DEG2RAD;
    if (Vector.length(axle) === 0 || elevation > AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE)
      return refuseKernel("tilt", "axis", elevation, "use a nonzero axle in the support plane");
    const forward: IAutoMovieVector3 = Vector.normalize(
      Vector.cross(axle, normal),
    );
    const axialSpeed: number = Vector.length(Vector.cross(velocity, forward));
    if (axialSpeed > tolerance / horizon)
      return refuseKernel("leaving", "velocity", axialSpeed, "give the wheel a velocity perpendicular to its axle");
    const axis: IAutoMovieVector3 = Vector.cross(normal, forward);
    if (props.spin !== undefined) {
      const offAxisSpin: number = Vector.length(Vector.cross(spin, axis));
      if (offAxisSpin > (AutoMovieEngineFilmTolerance.REFINEMENT_ANGLE * Quaternion.DEG2RAD) / horizon)
        return refuseKernel("tilt", "spin", offAxisSpin, "spin the wheel around its axle");
      spin = Vector.scale(axis, Vector.dot(axis, spin));
    }
    rotation = Quaternion.multiply(AutoMovieEngineMath.rotationBetween(axle, axis), rotation);
    velocity = Vector.scale(forward, Vector.dot(forward, velocity));
    lateralPull = Math.abs(Vector.dot(axis, pull));
    pull = Vector.scale(forward, Vector.dot(forward, pull));
    if (props.spin === undefined)
      spin = Vector.scale(Vector.cross(normal, velocity), 1 / radius);
  }

  const initial: IAutoMovieMotionFrameSample = {
    transform: {
      position: Vector.addScaled(props.from.position, normal, -gap),
      rotation,
    },
    velocity,
    angularVelocity: spin,
    acceleration: { ...ZERO },
  };
  // Bullet d3afe76, RollingFrictionDemo and btSequentialImpulseConstraintSolver,
  // and Jolt 7f019b7, FrictionTest. Reduce Bullet's contact rows to one plane:
  // tangent friction supplies an impulse at -r*n, and rolling resistance
  // supplies a separate opposing torque. Sliding evolves the contact velocity.
  const traction: number = surface.friction * support;
  if (traction < lateralPull)
    return refuseKernel("surface", "surface.friction", surface.friction, "provide enough traction to hold the wheel's lane", {
      minimum: lateralPull / support,
      unit: "",
    });
  const grip: number =
    lateralPull === 0
      ? traction
      : Math.sqrt((traction - lateralPull) * (traction + lateralPull));
  const drag: number = surface.resistance * support;
  const slip: IAutoMovieVector3 = props.spin === undefined
    ? { ...ZERO }
    : Vector.addScaled(velocity, Vector.cross(spin, normal), -radius);
  const carry: number =
    gyration <= 1 ? gyration / (1 + gyration) : 1 / (1 + 1 / gyration);
  const slipBrake: number = grip / carry;
  const lock: number = physicalPropRollStop(
    slip,
    pull,
    slipBrake,
  );
  const rolling: number = lock <= horizon ? start + lock : Infinity;
  const skidDuration: number = Math.min(lock, horizon);
  const skid: ((t: number) => IAutoMovieMotionFrameSample) | null =
    skidDuration === 0
      ? null
      : preparePhysicalPropRollPhase(
          {
            from: initial,
            driver: slip,
            pull,
            brake: slipBrake,
            coast: Vector.scale(pull, 1 - carry),
            carry,
            spin: (v: IAutoMovieVector3, t: number): IAutoMovieVector3 =>
              Vector.addScaled(
                spin,
                Vector.cross(
                  normal,
                  Vector.addScaled(Vector.subtract(velocity, v), pull, t),
                ),
                1 / (gyration * radius),
              ),
          },
          skidDuration,
        );

  const instants: IAutoMovieMotionTrajectory.IPlanInstant[] = [];
  let rest: number = Infinity;
  let last: number = end;
  let roll: ((t: number) => IAutoMovieMotionFrameSample) | null = null;
  let stopped: IAutoMovieMotionFrameSample = initial;
  if (rolling < Infinity) {
    const resistance: number = drag / (1 + gyration);
    const entry: IAutoMovieMotionFrameSample = skid === null
      ? initial
      : skid(lock);
    const joined: IAutoMovieVector3 = Vector.addScaled(
      Vector.addScaled(velocity, pull, lock * (1 - carry)),
      slip,
      -carry,
    );
    const drive: number = Vector.length(pull);
    const need: number =
      Vector.length(joined) === 0 && drag >= drive
        ? drive
        : drive * carry + resistance;
    if (grip < need)
      return refuseKernel("surface", "surface.friction", surface.friction, "provide enough traction for the no-slip constraint", {
        minimum: Math.hypot(need, lateralPull) / support,
        unit: "",
      });
    const twist: IAutoMovieVector3 = Vector.scale(
      normal,
      Vector.dot(spin, normal),
    );
    function rollingSpin(v: IAutoMovieVector3): IAutoMovieVector3 {
      return Vector.addScaled(twist, Vector.cross(normal, v), 1 / radius);
    }
    const rollingEntry: IAutoMovieMotionFrameSample = {
      ...entry,
      velocity: joined,
      angularVelocity: rollingSpin(joined),
    };
    const downhill: IAutoMovieVector3 = Vector.scale(pull, 1 / (1 + gyration));
    const stop: number = physicalPropRollStop(
      joined,
      downhill,
      resistance,
    );
    const readTo: number = horizon - lock;
    const travel: number = Math.min(readTo, stop);
    const moving: (t: number) => IAutoMovieMotionFrameSample =
      preparePhysicalPropRollPhase(
        {
          from: rollingEntry,
          driver: joined,
          pull: downhill,
          brake: resistance,
          coast: { ...ZERO },
          carry: 1,
          spin: rollingSpin,
        },
        travel,
      );
    instants.push({ time: rolling, label: "rolling" });
    roll = moving;
    if (stop < Infinity && stop <= readTo) {
      stopped = moving(stop);
      if (Vector.length(twist) === 0) {
        rest = rolling + stop;
        last = rest;
        instants.push({ time: rest, label: "rest" });
      } else {
        const settled: (t: number) => IAutoMovieMotionFrameSample =
          preparePhysicalPropRollPhase(
            {
              from: {
                ...stopped,
                velocity: { ...ZERO },
                angularVelocity: twist,
              },
              driver: { ...ZERO },
              pull: { ...ZERO },
              brake: 0,
              coast: { ...ZERO },
              carry: 1,
              spin: (): IAutoMovieVector3 => ({ ...twist }),
            },
            readTo - stop,
          );
        roll = (t: number): IAutoMovieMotionFrameSample =>
          t < stop ? moving(t) : settled(t - stop);
      }
    }
  }
  if (rest === Infinity && last < Infinity)
    stopped = roll === null ? skid!(horizon) : roll(horizon - lock);
  return {
    success: true,
    value: {
      start,
      end: last,
      rolling,
      rest,
      instants,
      at: (t: number): IAutoMovieMotionFrameSample => {
        if (t < start) return hold(initial);
        if (t >= last) return hold(stopped);
        return t < rolling || roll === null
          ? skid!(t - start)
          : roll(t - rolling);
      },
    },
  };
}

/** Copy an endpoint as a stationary frame. */
function hold(sample: IAutoMovieMotionFrameSample): IAutoMovieMotionFrameSample {
  return {
    transform: {
      position: { ...sample.transform.position },
      rotation: { ...sample.transform.rotation },
    },
    velocity: { ...ZERO },
    acceleration: { ...ZERO },
    angularVelocity: { ...ZERO },
  };
}
