import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanEntryState,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHeeled } from "./IHeeled";

/**
 * A planted foot whose hip has risen past the leg's full length from its
 * entry ankle, its heel raised about the ball by the least angle that brings
 * the ankle back within the leg's reach, the toes lifting from the foot by
 * the same angle so they stay flat, as a heel rises before the foot leaves
 * the floor. Closed form: the ankle turns on a circle about the ball's
 * lateral axis, and the circle meets the sphere of the leg's length about the
 * hip where `A cos θ + B sin θ = c`. Unchanged when the leg reaches it flat;
 * the angle of greatest reach where none reaches.
 *
 * @param foot The entry foot: its ankle and rotation.
 * @param ball The ball's contact point on the floor, world metres.
 * @param length The thigh's and the shank's length together, metres.
 * @returns The placement and the toes' flexion, degrees, for the hip joint
 *   now, world metres.
 */
export function prepareHeeled(
  foot: IAutoMovieMotionHumanEntryState.IFoot,
  ball: IAutoMovieVector3,
  length: number,
): (hip: IAutoMovieVector3) => IHeeled {
  const k: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineQuaternion.rotateVector(foot.rotation, {
      x: 1,
      y: 0,
      z: 0,
    }),
  );
  const about: ReturnType<typeof AutoMovieEngineQuaternion.prepareAxisAngle> =
    AutoMovieEngineQuaternion.prepareAxisAngle(k);
  const r: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    foot.ankle,
    ball,
  );
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    k,
    AutoMovieEngineVector3.dot(r, k),
  );
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(r, along);
  const turned: IAutoMovieVector3 = AutoMovieEngineVector3.cross(k, across);
  const reach: number = AutoMovieEngineVector3.dot(r, r);
  const squared: number = length * length;
  function ankle(theta: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      ball,
      AutoMovieEngineVector3.add(
        along,
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(across, Math.cos(theta)),
          AutoMovieEngineVector3.scale(turned, Math.sin(theta)),
        ),
      ),
    );
  }
  return (hip: IAutoMovieVector3): IHeeled => {
    if (AutoMovieEngineVector3.distance(hip, foot.ankle) <= length)
      return { ankle: foot.ankle, rotation: foot.rotation, toes: 0 };
    const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(hip, ball);
    const A: number = AutoMovieEngineVector3.dot(d, across);
    const B: number = AutoMovieEngineVector3.dot(d, turned);
    const c: number =
      (AutoMovieEngineVector3.dot(d, d) + reach - squared) / 2 -
      AutoMovieEngineVector3.dot(d, along);
    const rho: number = Math.hypot(A, B);
    const phi: number = Math.atan2(B, A);
    const spread: number = Math.acos(Math.max(-1, Math.min(1, c / rho)));
    // Of the two crossings, the smaller turn that raises the ankle.
    const candidates: number[] = [phi - spread, phi + spread]
      .map((theta: number): number =>
        Math.atan2(Math.sin(theta), Math.cos(theta)),
      )
      .filter((theta: number): boolean => ankle(theta).y > foot.ankle.y);
    const theta: number =
      candidates.length === 0
        ? 0
        : candidates.reduce((a: number, b: number): number =>
            Math.abs(b) < Math.abs(a) ? b : a,
          );
    return {
      ankle: ankle(theta),
      rotation: AutoMovieEngineQuaternion.multiply(
        about((theta * 180) / Math.PI),
        foot.rotation,
      ),
      toes: (Math.abs(theta) * 180) / Math.PI,
    };
  };
}
