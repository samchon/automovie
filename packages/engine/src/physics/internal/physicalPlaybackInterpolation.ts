import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalImpulseEvent,
  IAutoMoviePhysicalSegmentState,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import {
  cubicHermiteValueMath,
} from "../../math/internal/cubicHermiteValueMath";
import {
  AutoMovieEnginePhysicalRotationVector,
} from "../AutoMovieEnginePhysicalRotationVector";

/*
 * How a cached physical performance is read between two stored frames, shared
 * by the live cache and the solver-free playback reader so both read the same
 * bits.
 *
 * A stored frame keeps each segment's pose and the velocities the solver left
 * it, so between two frames the segment follows the cubic those velocities
 * give rather than a chord: a cubic Hermite position (glTF's cubic spline
 * basis, `cubicHermiteValue`) and, for the rotation, the cumulative cubic
 * Bezier on unit quaternions of Kim, Kim and Shin 1995 ("A General
 * Construction Scheme for Unit Quaternion Curves with Simple High Order
 * Derivatives", SIGGRAPH, section 4), its first and last control rotations
 * set by the stored angular velocities so the curve leaves and enters with
 * them. A chord at 120 cached intervals per second bends a tumbling prop's
 * path at every frame; the cubic follows the substeps' path.
 *
 * Two velocity breaks the cubic cannot see are read as chords instead
 * (`breaks`): a contact episode of the segment in the interval, where the
 * cubic would swing through the contact the solver resolved, and an impulse
 * at the interval's start, after which the stored start velocity is the one
 * before the blow.
 */
export namespace physicalPlaybackInterpolation {
  /*
   * The segments one cached interval reads as chords: by body, the bones
   * touching a contact episode there, and the bodies an impulse strikes at the
   * interval's start.
   */
  export interface IBreaks {
    /*
     * Bones by scene body whose contact episodes include the interval.
     */
    touching: Map<string, Set<string>>;

    /*
     * Scene bodies an impulse strikes at the interval's start.
     */
    struck: Set<string>;
  }

  /*
   * The breaks of the cached interval `[low, low + 1] / rate`. A receipt
   * stamps the cached frame closing each interval its contact touched, so it
   * includes the interval whose end lies within its episode.
   */
  export function breaks(
    contacts: readonly IAutoMovieContactReceipt[],
    impulses: readonly IAutoMoviePhysicalImpulseEvent[],
    rate: number,
    low: number,
  ): IBreaks {
    const touching: Map<string, Set<string>> = new Map();
    const end: number = low + 1;
    for (const receipt of contacts) {
      if (
        Math.round(receipt.seconds * rate) > end ||
        Math.round(receipt.endSeconds * rate) < end
      )
        continue;
      for (const side of [receipt.a, receipt.b]) {
        const bones: Set<string> | undefined = touching.get(side.body);
        if (bones === undefined) touching.set(side.body, new Set([side.bone]));
        else bones.add(side.bone);
      }
    }
    const struck: Set<string> = new Set();
    for (const impulse of impulses)
      if (Math.round(impulse.seconds * rate) === low) struck.add(impulse.body);
    return { touching, struck };
  }

  /*
   * Whether a segment reads the interval of `breaks` as a chord.
   */
  export function broken(breaks: IBreaks, body: string, bone: string): boolean {
    return (
      breaks.struck.has(body) || breaks.touching.get(body)?.has(bone) === true
    );
  }

  /*
   * A segment's state at `fraction` of the way from record `a` to record `b`,
   * `span` seconds apart. Fraction zero, or two bit-identical records, return a
   * copy of `a`, so a cached instant and a held pose read their stored bits.
   */
  export function segment(
    a: IAutoMoviePhysicalSegmentState,
    b: IAutoMoviePhysicalSegmentState,
    span: number,
    fraction: number,
    chord: boolean,
  ): IAutoMoviePhysicalSegmentState {
    if (fraction === 0 || same(a, b)) return copy(a);
    return chord ? linear(a, b, fraction) : cubic(a, b, span, fraction);
  }

  /*
   * The pre-cubic reading: linear positions and velocities and the
   * shortest-arc rotation.
   */
  function linear(
    a: IAutoMoviePhysicalSegmentState,
    b: IAutoMoviePhysicalSegmentState,
    t: number,
  ): IAutoMoviePhysicalSegmentState {
    function lerp(
      p: IAutoMovieVector3,
      q: IAutoMovieVector3,
    ): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        p,
        AutoMovieEngineVector3.scale(AutoMovieEngineVector3.subtract(q, p), t),
      );
    }
    return {
      position: lerp(a.position, b.position),
      rotation: AutoMovieEngineQuaternion.slerp(a.rotation, b.rotation, t),
      velocity: lerp(a.velocity, b.velocity),
      angularVelocity: lerp(a.angularVelocity, b.angularVelocity),
    };
  }

  /*
   * The cubic reading. With `u` the fraction and `h` the span, the rotation is
   * `q(u) = qa exp(B1 r1) exp(B2 r2) exp(B3 r3)` on the cumulative Bernstein
   * basis `B1 = 1 - (1 - u)^3`, `B2 = 3u^2 - 2u^3`, `B3 = u^3`, where `r1` and
   * `r3` are a third of the stored body-frame angular velocities times `h`
   * and `r2` closes the curve on `qb`. Its body-frame angular velocity is
   * `(Ad(E3 E2)^-1 r1 B1' + Ad(E3)^-1 r2 B2' + r3 B3') / h` with `Ei` the
   * factors, so at `u = 0` and `u = 1` it is the stored one.
   */
  function cubic(
    a: IAutoMoviePhysicalSegmentState,
    b: IAutoMoviePhysicalSegmentState,
    h: number,
    u: number,
  ): IAutoMoviePhysicalSegmentState {
    function axis(key: "x" | "y" | "z"): [number, number] {
      const value: number = cubicHermiteValueMath(
        a.position[key],
        a.velocity[key],
        b.position[key],
        b.velocity[key],
        h,
        u,
      );
      // The Hermite basis's derivative, per second.
      const rate: number =
        ((6 * u * u - 6 * u) * (a.position[key] - b.position[key])) / h +
        (3 * u * u - 4 * u + 1) * a.velocity[key] +
        (3 * u * u - 2 * u) * b.velocity[key];
      return [value, rate];
    }
    const [px, vx]: [number, number] = axis("x");
    const [py, vy]: [number, number] = axis("y");
    const [pz, vz]: [number, number] = axis("z");

    const r1: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      local(a.rotation, a.angularVelocity),
      h / 3,
    );
    const r3: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      local(b.rotation, b.angularVelocity),
      h / 3,
    );
    const r2: IAutoMovieVector3 = AutoMovieEnginePhysicalRotationVector.log(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(AutoMovieEnginePhysicalRotationVector.exp(r1)),
          AutoMovieEngineQuaternion.multiply(
            AutoMovieEngineQuaternion.inverse(a.rotation),
            b.rotation,
          ),
        ),
        AutoMovieEngineQuaternion.inverse(AutoMovieEnginePhysicalRotationVector.exp(r3)),
      ),
    );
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
        1 / h,
      ),
    };
  }

  /*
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

  /*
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

  /*
   * Whether two vectors' components carry the same bits.
   */
  function equal(p: IAutoMovieVector3, q: IAutoMovieVector3): boolean {
    return Object.is(p.x, q.x) && Object.is(p.y, q.y) && Object.is(p.z, q.z);
  }

  /*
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
}
