import type {
  IAutoMoviePhysicalSegmentState,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCoreMath } from "../../math/algebra/AutoMovieCoreMath";
import { AutoMovieCoreQuaternion } from "../../math/algebra/AutoMovieCoreQuaternion";
import { AutoMovieCoreVector3 } from "../../math/algebra/AutoMovieCoreVector3";
import { AutoMovieCorePhysicalRotationVector } from "../../physics/dynamics/AutoMovieCorePhysicalRotationVector";
import { cubicHermiteBasis } from "../interpolation/interpolation/cubicHermiteBasis";

/* Position follows the glTF cubic Hermite basis. Rotation follows the
 * cumulative cubic of Kim, Kim and Shin (SIGGRAPH 1995, section 4).
 * At contact and impulse discontinuities both read the chord instead.
 */

/**
 * A segment's state at `u` of the way from record `a` to record `b`,
 * `duration` seconds apart. Ratio zero, or two bit-identical records, return
 * a copy of `a`, so a cached instant and a held pose read their stored bits.
 */
export function preparePhysicalPlaybackSegment(
  duration: number,
): (
  a: IAutoMoviePhysicalSegmentState,
  b: IAutoMoviePhysicalSegmentState,
  chord: boolean,
) => (u: number) => IAutoMoviePhysicalSegmentState {
  const cubic: ReturnType<typeof prepareCubic> = prepareCubic(duration);
  return (a, b, chord) => {
    if (same(a, b)) return () => copy(a);
    const interpolate = chord ? prepareLinear(a, b) : cubic(a, b);
    return (u) => u === 0 ? copy(a) : interpolate(u);
  };
}

/**
 * The pre-cubic reading: linear positions and velocities and the
 * shortest-arc rotation.
 */
function prepareLinear(
  a: IAutoMoviePhysicalSegmentState,
  b: IAutoMoviePhysicalSegmentState,
): (u: number) => IAutoMoviePhysicalSegmentState {
  const position = AutoMovieCoreVector3.prepareLerp(a.position, b.position);
  const rotation = AutoMovieCoreQuaternion.prepareSlerp(a.rotation, b.rotation);
  const velocity = AutoMovieCoreVector3.prepareLerp(a.velocity, b.velocity);
  const angularVelocity = AutoMovieCoreVector3.prepareLerp(
    a.angularVelocity,
    b.angularVelocity,
  );
  return (u) => ({
    position: position(u),
    rotation: rotation(u),
    velocity: velocity(u),
    angularVelocity: angularVelocity(u),
  });
}

/**
 * The cubic reading. With `u` the fraction and `h` the span, the rotation is
 * `q(u) = qa exp(B1 r1) exp(B2 r2) exp(B3 r3)` on the cumulative Bernstein
 * basis `B1 = 1 - (1 - u)^3`, `B2 = 3u^2 - 2u^3`, `B3 = u^3`, where `r1` and
 * `r3` are a third of the stored body-frame angular velocities times `h`
 * and `r2` closes the curve on `qb`. Its body-frame angular velocity is
 * `(Ad(E3 E2)^-1 r1 B1' + Ad(E3)^-1 r2 B2' + r3 B3') / h` with `Ei` the
 * factors, so at `u = 0` and `u = 1` it is the stored one.
 */
function prepareCubic(
  h: number,
): (
  a: IAutoMoviePhysicalSegmentState,
  b: IAutoMoviePhysicalSegmentState,
) => (u: number) => IAutoMoviePhysicalSegmentState {
  const third: number = h / 3;
  const perSecond: number = 1 / h;
  return (a, b) => {
    function prepareAxis(
      key: "x" | "y" | "z",
    ): (u: number) => [number, number] {
      const velocityA = a.velocity[key];
      const velocityB = b.velocity[key];
      const travel = a.position[key] - b.position[key];
      const position = AutoMovieCoreMath.prepareCubicHermiteValue(
        a.position[key],
        velocityA,
        b.position[key],
        velocityB,
        h,
      );
      const weights: [number, number, number, number] = [0, 0, 0, 0];
      return (u) => {
        // The Hermite basis's derivative, per second.
        const [h00, h10, , h11] = cubicHermiteBasis(u, 1, weights);
        return [
          position(u),
          (h00 * travel) / h + h10 * velocityA + h11 * velocityB,
        ];
      };
    }
    const x = prepareAxis("x");
    const y = prepareAxis("y");
    const z = prepareAxis("z");

    const r1: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      local(a.rotation, a.angularVelocity),
      third,
    );
    const r3: IAutoMovieVector3 = AutoMovieCoreVector3.scale(
      local(b.rotation, b.angularVelocity),
      third,
    );
    const r2: IAutoMovieVector3 = AutoMovieCorePhysicalRotationVector.log(
      AutoMovieCoreQuaternion.multiply(
        AutoMovieCoreQuaternion.multiply(
          AutoMovieCoreQuaternion.inverse(
            AutoMovieCorePhysicalRotationVector.exp(r1),
          ),
          AutoMovieCoreQuaternion.multiply(
            AutoMovieCoreQuaternion.inverse(a.rotation),
            b.rotation,
          ),
        ),
        AutoMovieCoreQuaternion.inverse(
          AutoMovieCorePhysicalRotationVector.exp(r3),
        ),
      ),
    );
    return (u) => {
      const [px, vx] = x(u);
      const [py, vy] = y(u);
      const [pz, vz] = z(u);
      const s: number = 1 - u;
      const e1: IAutoMovieQuaternion = AutoMovieCorePhysicalRotationVector.exp(
        AutoMovieCoreVector3.scale(r1, 1 - s * s * s),
      );
      const e2: IAutoMovieQuaternion = AutoMovieCorePhysicalRotationVector.exp(
        AutoMovieCoreVector3.scale(r2, 3 * u * u - 2 * u * u * u),
      );
      const e3: IAutoMovieQuaternion = AutoMovieCorePhysicalRotationVector.exp(
        AutoMovieCoreVector3.scale(r3, u * u * u),
      );
      const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
        AutoMovieCoreQuaternion.multiply(
          AutoMovieCoreQuaternion.multiply(a.rotation, e1),
          e2,
        ),
        e3,
      );
      const body: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        AutoMovieCoreVector3.add(
          AutoMovieCoreVector3.scale(
            local(AutoMovieCoreQuaternion.multiply(e2, e3), r1),
            3 * s * s,
          ),
          AutoMovieCoreVector3.scale(local(e3, r2), 6 * u * s),
        ),
        AutoMovieCoreVector3.scale(r3, 3 * u * u),
      );
      return {
        position: { x: px, y: py, z: pz },
        rotation,
        velocity: { x: vx, y: vy, z: vz },
        angularVelocity: AutoMovieCoreVector3.scale(
          AutoMovieCoreQuaternion.rotateVector(rotation, body),
          perSecond,
        ),
      };
    };
  };
}

/**
 * A world vector in the frame `rotation` carries: `R^-1 v`.
 */
function local(
  rotation: IAutoMovieQuaternion,
  vector: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieCoreQuaternion.rotateVector(
    AutoMovieCoreQuaternion.inverse(rotation),
    vector,
  );
}

/**
 * Whether two records carry the same bits.
 */
function same(
  a: IAutoMoviePhysicalSegmentState,
  b: IAutoMoviePhysicalSegmentState,
): boolean {
  return (
    equal(a.position, b.position) &&
    equal(a.rotation, b.rotation) &&
    Object.is(a.rotation.w, b.rotation.w) &&
    equal(a.velocity, b.velocity) &&
    equal(a.angularVelocity, b.angularVelocity)
  );
}

/**
 * Whether two vectors' components carry the same bits.
 */
function equal(p: IAutoMovieVector3, q: IAutoMovieVector3): boolean {
  return Object.is(p.x, q.x) && Object.is(p.y, q.y) && Object.is(p.z, q.z);
}

/**
 * A detached copy of a record.
 */
function copy(
  state: IAutoMoviePhysicalSegmentState,
): IAutoMoviePhysicalSegmentState {
  return {
    position: { ...state.position },
    rotation: { ...state.rotation },
    velocity: { ...state.velocity },
    angularVelocity: { ...state.angularVelocity },
  };
}
