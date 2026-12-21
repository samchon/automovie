import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieQuaternion,
  IAutoMovieMotionBodyState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { copyOrbitalFrame as copyFrame } from "./copyOrbitalFrame";
import { holdOrbitalFrame as hold } from "./holdOrbitalFrame";
import type { IClohessyWiltshire } from "./IClohessyWiltshire";
import type { IDockingAttitude } from "./IDockingAttitude";
import { coastAcceleration } from "./coastAcceleration";
import { prepareClohessyWiltshire } from "./prepareClohessyWiltshire";
import { prepareCoastPosition } from "./prepareCoastPosition";
import { prepareDockingAttitude } from "./prepareDockingAttitude";
import { zero } from "./zero";

/**
 * Plans an approach to a docking port and a straight run along its axis.
 */
export function orbitDock(
  props: {
    start: number; corridorTime: number; end: number; rate: number;
    corridor: number; contact: number; axis: IAutoMovieVector3;
    port: IAutoMovieVector3; from: IAutoMovieMotionBodyState; attitude?: IAutoMovieQuaternion;
  },
) {
  const { start, corridorTime, end, rate, corridor, contact } =
    props;
  if (corridorTime <= start)
    return null;
  if (end <= corridorTime)
    return null;
  if (corridor <= 0)
    return null;
  const inverseClose: number = 1 / (end - corridorTime);
  const maximumContact: number = 3 * corridor * inverseClose;
  if (contact <= 0 || contact > maximumContact)
    return null;
  const length: number = AutoMovieGeometryVector3.length(props.axis);
  if (length === 0)
    return null;
  const axis: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    props.axis,
    1 / length,
  );
  const point: IAutoMovieVector3 = AutoMovieGeometryVector3.copy(props.port);
  const entry: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
    point,
    AutoMovieGeometryVector3.scale(axis, corridor),
  );
  const origin: IAutoMovieVector3 = AutoMovieGeometryVector3.copy(
    props.from.position,
  );
  const duration: number = corridorTime - start;
  const coefficients: (t: number) => IClohessyWiltshire =
    prepareClohessyWiltshire(rate);
  const transfer: IClohessyWiltshire = coefficients(duration);
  const baseline: IAutoMovieVector3 = prepareCoastPosition(
    origin,
    props.from.velocity,
  )(transfer);
  const miss: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
    entry,
    baseline,
  );
  const impulse: number[] | null = AutoMovieGeometryMath.solveLinearSystem(
    [
      [transfer.sine, 0, 0],
      [0, transfer.sine, transfer.coupling],
      [0, -transfer.coupling, transfer.ahead],
    ],
    [miss.x, miss.y, miss.z],
  );
  if (impulse === null)
    return null;
  const velocity: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
    props.from.velocity,
    { x: impulse[0]!, y: impulse[1]!, z: impulse[2]! },
  );
  const coastPosition: (step: IClohessyWiltshire) => IAutoMovieVector3 =
    prepareCoastPosition(origin, velocity);
  const along: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(axis, -1);
  const reference: IAutoMovieVector3 =
    Math.abs(along.y) < 1 ? { x: 0, y: 1, z: 0 } : { x: 0, y: 0, z: 1 };
  const right: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(
    AutoMovieGeometryVector3.cross(reference, along),
  );
  const rotation: IAutoMovieQuaternion =
    AutoMovieGeometryMath.quaternionFromBasis(
      right,
      AutoMovieGeometryVector3.cross(along, right),
      along,
    );
  const attitude: (t: number) => IDockingAttitude = prepareDockingAttitude(
    props.attitude ?? rotation,
    rotation,
    1 / duration,
  );
  const rateSquared: number = rate * rate;
  const twiceRate: number = 2 * rate;
  const normalVelocity: number = -rateSquared * origin.x;
  const radialVelocity: number =
    3 * rateSquared * origin.y + twiceRate * velocity.z;
  const alongVelocity: number = -6 * rate * origin.y;
  const coriolis: number = -twiceRate * velocity.y;
  const closeSlope: number = contact / inverseClose;
  const b2: number = 3 * corridor - 2 * closeSlope;
  const b3: number = closeSlope - 2 * corridor;
  const v2: number = -2 * b2 * inverseClose;
  const v3: number = -3 * b3 * inverseClose;
  const a2: number = -v2 * inverseClose;
  const a3: number = -2 * v3 * inverseClose;
  const firstRotation: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.copy(
    props.attitude ?? rotation,
  );
  const initial: IAutoMovieMotionFrameSample = {
    transform: { position: origin, rotation: firstRotation },
    velocity,
    acceleration: coastAcceleration(origin, velocity, rateSquared, twiceRate),
    angularVelocity: zero(),
  };
  const firstClose: IAutoMovieMotionFrameSample = {
    transform: { position: entry, rotation },
    velocity: zero(),
    acceleration: AutoMovieGeometryVector3.scale(axis, a2 + a3),
    angularVelocity: zero(),
  };
  const last: IAutoMovieMotionFrameSample = {
    transform: { position: point, rotation },
    velocity: AutoMovieGeometryVector3.scale(axis, -contact),
    acceleration: AutoMovieGeometryVector3.scale(axis, a2),
    angularVelocity: zero(),
  };
  return {
      start,
      end,
      instants: [
        { time: corridorTime, label: "corridor" },
        { time: end, label: "contact" },
      ],
      at: (t: number): IAutoMovieMotionFrameSample => {
        if (t < start) return hold(origin, firstRotation);
        if (t === start) return copyFrame(initial);
        if (t < corridorTime) {
          const local: number = t - start;
          const step: IClohessyWiltshire = coefficients(local);
          const position: IAutoMovieVector3 = coastPosition(step);
          const currentVelocity: IAutoMovieVector3 = {
            x: normalVelocity * step.sine + velocity.x * step.cosine,
            y: radialVelocity * step.sine + velocity.y * step.cosine,
            z:
              alongVelocity * step.deficit +
              coriolis * step.sine +
              (4 * step.cosine - 3) * velocity.z,
          };
          const current: IDockingAttitude = attitude(local);
          return {
            transform: { position, rotation: current.rotation },
            velocity: currentVelocity,
            acceleration: coastAcceleration(
              position,
              currentVelocity,
              rateSquared,
              twiceRate,
            ),
            angularVelocity: current.angularVelocity,
          };
        }
        if (t === corridorTime) return copyFrame(firstClose);
        if (t === end) return copyFrame(last);
        if (t > end) return hold(point, rotation);
        const u: number = (end - t) * inverseClose;
        return {
          transform: {
            position: AutoMovieGeometryVector3.add(
              point,
              AutoMovieGeometryVector3.scale(
                axis,
                u * (closeSlope + u * (b2 + u * b3)),
              ),
            ),
            rotation: AutoMovieGeometryQuaternion.copy(rotation),
          },
          velocity: AutoMovieGeometryVector3.scale(
            axis,
            -contact + u * (v2 + u * v3),
          ),
          acceleration: AutoMovieGeometryVector3.scale(axis, a2 + u * a3),
          angularVelocity: zero(),
        };
      },
  };
}
