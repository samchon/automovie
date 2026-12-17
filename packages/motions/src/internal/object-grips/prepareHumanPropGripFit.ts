import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanGripContact } from "./IHumanGripContact";
import type { IHumanPreparedGripContact } from "./IHumanPreparedGripContact";
import { composeHumanGripRotation } from "./composeHumanGripRotation";

/** Use two displayed grips to recover the prop frame from fixed or moving sockets. */
export function prepareHumanPropGripFit<Live extends unknown[]>(
  first: IHumanPreparedGripContact<Live>,
  second: IHumanPreparedGripContact<Live>,
): (
  handA: IAutoMovieRigidTransform,
  handB: IAutoMovieRigidTransform,
  ...live: Live
) => IAutoMovieRigidTransform {
  const a: IHumanGripContact | undefined = first.fixed;
  const b: IHumanGripContact | undefined = second.fixed;
  if (a !== undefined && b !== undefined) {
    const line: IHumanGripLine = createHumanGripLine(a, b);
    return (
      handA: IAutoMovieRigidTransform,
      handB: IAutoMovieRigidTransform,
      ..._live: Live
    ): IAutoMovieRigidTransform =>
      fitHumanGripLine(line, a.rotation, b.rotation, handA, handB);
  }
  return (handA, handB, ...live): IAutoMovieRigidTransform => {
    const currentA: IHumanGripContact = first.read(handA, ...live);
    const currentB: IHumanGripContact = second.read(handB, ...live);
    return fitHumanGripLine(
      createHumanGripLine(currentA, currentB),
      currentA.rotation,
      currentB.rotation,
      handA,
      handB,
    );
  };
}

interface IHumanGripLine {
  middle: IAutoMovieVector3;
  direction: IAutoMovieVector3 | undefined;
}

/** Keep the midpoint and admitted direction of the prop's grip line. */
function createHumanGripLine(
  a: IHumanGripContact,
  b: IHumanGripContact,
): IHumanGripLine {
  return {
    middle: midpoint(a.point, b.point),
    direction: direction(a.point, b.point),
  };
}

function fitHumanGripLine(
  line: IHumanGripLine,
  offsetA: IAutoMovieQuaternion,
  offsetB: IAutoMovieQuaternion,
  handA: IAutoMovieRigidTransform,
  handB: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const blended: IAutoMovieQuaternion = AutoMovieCoreQuaternion.prepareSlerp(
    composeHumanGripRotation(handA.rotation, offsetA),
    composeHumanGripRotation(handB.rotation, offsetB),
  )(0.5);
  const between: IAutoMovieVector3 | undefined = direction(
    handA.position,
    handB.position,
  );
  const rotation: IAutoMovieQuaternion =
    line.direction === undefined || between === undefined
      ? blended
      : align(blended, line.direction, between);
  return {
    position: AutoMovieCoreVector3.subtract(
      midpoint(handA.position, handB.position),
      AutoMovieCoreQuaternion.rotateVector(rotation, line.middle),
    ),
    rotation,
  };
}

function midpoint(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieCoreVector3.scale(AutoMovieCoreVector3.add(a, b), 0.5);
}

/** Admit a direction using the fit's original minimum span in metres. */
function direction(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): IAutoMovieVector3 | undefined {
  const span: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(b, a);
  return AutoMovieCoreVector3.length(span) < 1e-9
    ? undefined
    : AutoMovieCoreVector3.normalize(span);
}

/** Turn the blended grip direction towards the displayed sockets. */
function align(
  blended: IAutoMovieQuaternion,
  local: IAutoMovieVector3,
  between: IAutoMovieVector3,
): IAutoMovieQuaternion {
  // Bullet d3afe76132fc76b0f9b2359cbaef47a3766e7fbb:
  // src/LinearMath/btQuaternion.h, shortestArcQuatNormalize2 uses unit vectors.
  // Godot 7c97c297793ce4711679491d34693a5719a79ebe:
  // core/math/vector3.h, Vector3::angle_to uses atan2(|cross|, dot).
  const along: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    blended,
    local,
  );
  const axis: IAutoMovieVector3 = AutoMovieCoreVector3.cross(along, between);
  const sine: number = AutoMovieCoreVector3.length(axis);
  const cosine: number = AutoMovieCoreVector3.dot(along, between);
  if (sine < PERPENDICULAR && cosine > 0) return blended;
  const swing: IAutoMovieQuaternion =
    sine < PERPENDICULAR
      ? AutoMovieCoreQuaternion.prepareAxisAngle(across(blended, along))(180)
      : AutoMovieCoreQuaternion.prepareAxisAngle(
          AutoMovieCoreVector3.scale(axis, 1 / sine),
        )((Math.atan2(sine, cosine) * 180) / Math.PI);
  return composeHumanGripRotation(swing, blended);
}

/** Preserve the blended prop's projected up for an opposed grip line. */
function across(
  blended: IAutoMovieQuaternion,
  along: IAutoMovieVector3,
): IAutoMovieVector3 {
  function off(local: IAutoMovieVector3): IAutoMovieVector3 {
    const v: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      blended,
      local,
    );
    return AutoMovieCoreVector3.subtract(
      v,
      AutoMovieCoreVector3.scale(along, AutoMovieCoreVector3.dot(v, along)),
    );
  }
  const up: IAutoMovieVector3 = off({ x: 0, y: 1, z: 0 });
  return AutoMovieCoreVector3.normalize(
    AutoMovieCoreVector3.length(up) < PERPENDICULAR
      ? off({ x: 1, y: 0, z: 0 })
      : up,
  );
}

/** Cutoff for the perpendicular component of a unit direction. */
const PERPENDICULAR: number = 1e-9;
