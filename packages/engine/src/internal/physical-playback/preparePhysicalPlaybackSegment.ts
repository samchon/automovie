import type {
  IAutoMoviePhysicalSegmentState,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";
import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { AutoMovieEnginePhysicalRotationVector } from "../../physics/AutoMovieEnginePhysicalRotationVector";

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
  const position = AutoMovieEngineVector3.prepareLerp(a.position, b.position);
  const rotation = AutoMovieEngineQuaternion.prepareSlerp(
    a.rotation,
    b.rotation,
  );
  const velocity = AutoMovieEngineVector3.prepareLerp(a.velocity, b.velocity);
  const angularVelocity = AutoMovieEngineVector3.prepareLerp(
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
    function prepareAxis(key: "x" | "y" | "z"): (u: number) => [number, number] {
      const velocityA = a.velocity[key];
      const velocityB = b.velocity[key];
      const travel = a.position[key] - b.position[key];
      const position = AutoMovieEngineMath.prepareCubicHermiteValue(
        a.position[key],
        velocityA,
        b.position[key],
        velocityB,
        h,
      );
      return (u) => [
        position(u),
        // The Hermite basis's derivative, per second.
        ((6 * u * u - 6 * u) * travel) / h +
          (3 * u * u - 4 * u + 1) * velocityA +
          (3 * u * u - 2 * u) * velocityB,
      ];
    }
    const x = prepareAxis("x");
    const y = prepareAxis("y");
    const z = prepareAxis("z");

    const r1: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      local(a.rotation, a.angularVelocity),
      third,
    );
    const r3: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      local(b.rotation, b.angularVelocity),
      third,
    );
    const r2: IAutoMovieVector3 = AutoMovieEnginePhysicalRotationVector.log(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(
            AutoMovieEnginePhysicalRotationVector.exp(r1),
          ),
          AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.inverse(a.rotation),
            b.rotation,
          ),
        ),
        AutoMovieEngineQuaternion.inverse(
          AutoMovieEnginePhysicalRotationVector.exp(r3),
        ),
      ),
    );
    return (u) => {
      const [px, vx] = x(u);
      const [py, vy] = y(u);
      const [pz, vz] = z(u);
      const s: number = 1 - u;
      const e1: IAutoMovieQuaternion = AutoMovieEnginePhysicalRotationVector.exp(
        AutoMovieEngineVector3.scale(r1, 1 - s * s * s),
      );
      const e2: IAutoMovieQuaternion = AutoMovieEnginePhysicalRotationVector.exp(
        AutoMovieEngineVector3.scale(r2, 3 * u * u - 2 * u * u * u),
      );
      const e3: IAutoMovieQuaternion = AutoMovieEnginePhysicalRotationVector.exp(
        AutoMovieEngineVector3.scale(r3, u * u * u),
      );
      const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.multiply(a.rotation, e1),
          e2,
        ),
        e3,
      );
      const body: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(
            local(AutoMovieEngineQuaternion.multiply(e2, e3), r1),
            3 * s * s,
          ),
          AutoMovieEngineVector3.scale(local(e3, r2), 6 * u * s),
        ),
        AutoMovieEngineVector3.scale(r3, 3 * u * u),
      );
      return {
        position: { x: px, y: py, z: pz },
        rotation,
        velocity: { x: vx, y: vy, z: vz },
        angularVelocity: AutoMovieEngineVector3.scale(
          AutoMovieEngineQuaternion.rotateVector(rotation, body),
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
  return AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(rotation),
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
