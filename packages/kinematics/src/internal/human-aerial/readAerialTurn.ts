import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryUnitStepOperations as Unit,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion as Rotation, IAutoMovieVector3 as Vector } from "@automovie/interface";
import type { AutoMoviePhysicsMomentumOperations as Momentum } from "@automovie/physics";

/**
 * Read the attitude of a flight at any second, and how far the root lies from
 * the course that joins its release and its touchdown.
 *
 * The mass centre flies the parabola of the course between its own places at
 * those two instants, and the root hangs from it:
 * `root = centre - rotation * centre(pose)`.
 *
 * @param shift Metres from the course's end to the root as the body touches down.
 */
export function readAerialTurn(
  records: readonly Momentum.IFreeFlightRotationRecord[],
  entry: Rotation,
  shift: Vector = { x: 0, y: 0, z: 0 },
) {
  const first = records[0]!, last = records[records.length - 1]!;
  const start = first.time;
  const initial = Q.rotateVector(entry, first.centre);
  const final = V.add(shift, Q.rotateVector(Q.multiply(entry, last.q), last.centre));
  // Shift the ballistic chord from root endpoints to centre-of-mass endpoints.
  const drift = V.scale(V.subtract(final, initial), 1 / (last.time - start));
  const rows = records.map(({ time, q, spin, centre, velocity }) => {
    const rotation = Q.multiply(entry, q);
    const turn = Q.rotateVector(entry, spin);
    const dq = Q.multiply({ ...turn, w: 0 }, rotation);
    const arm = Q.rotateVector(rotation, centre);
    return {
      time, rotation, dq, offset: V.subtract(V.addScaled(initial, drift, time - start), arm),
      rate: V.subtract(drift, V.add(V.cross(turn, arm), Q.rotateVector(rotation, velocity))),
    };
  });
  return {
    times: rows.map(({ time }) => time),
    at(time: number) {
      let lo = 0, hi = rows.length - 1;
      while (hi - lo > 1) {
        const mid = lo + Math.floor((hi - lo) / 2);
        if (time < rows[mid]!.time) hi = mid;
        else lo = mid;
      }
      const a = rows[lo]!, b = rows[hi]!;
      const h = b.time - a.time;
      const u = Math.max(0, Math.min(1, (time - a.time) / h));
      const p = Unit.smoothstep(u), v = Unit.smoothstepRate(u) / h;
      const left = h * u * (1 - u) ** 2, right = h * u * u * (u - 1);
      const dl = (1 - u) * (1 - 3 * u), dr = u * (3 * u - 2);
      const value = (k: keyof Rotation) => (1 - p) * a.rotation[k] + p * b.rotation[k] +
        (left * a.dq[k] + right * b.dq[k]) / 2;
      const rate = (k: keyof Rotation) => 2 * v * (b.rotation[k] - a.rotation[k]) +
        dl * a.dq[k] + dr * b.dq[k];
      const raw = { x: value("x"), y: value("y"), z: value("z"), w: value("w") };
      const rotation = Q.normalize(raw);
      const spin = Q.multiply({ x: rate("x"), y: rate("y"), z: rate("z"), w: rate("w") }, Q.inverse(rotation));
      const norm = Math.hypot(raw.x, raw.y, raw.z, raw.w);
      const change = V.subtract(b.offset, a.offset);
      return {
        rotation, angularVelocity: { x: spin.x / norm, y: spin.y / norm, z: spin.z / norm },
        offset: V.addScaled(V.addScaled(V.addScaled(a.offset, change, p), a.rate, left), b.rate, right),
        velocity: V.addScaled(V.addScaled(V.scale(change, v), a.rate, dl), b.rate, dr),
      };
    },
  };
}
