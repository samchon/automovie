import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion as Rotation,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { aerialMassHistory } from "./aerialMassHistory";

type Shape = NonNullable<ReturnType<NonNullable<ReturnType<typeof aerialMassHistory>>>>;
interface State {
  readonly q: Rotation;
  readonly tangent: Vector[];
}

/**
 * c86e551ac2 airborneRotationPrepareIntegrate: R' = R [w]x,
 * w = I^-1 (R^T L - h), with h measured in the unturned body.
 * The three body tangents differentiate that very trajectory with respect
 * to the components of its constant world angular momentum.
 */
export function integrateAerialTurn(
  table: readonly { time: number; shape: Shape }[],
  axes: Rotation,
  directions: readonly Vector[],
  momentum: Vector,
) {
  const back = Q.inverse(axes);
  const zero = { x: 0, y: 0, z: 0 };
  let state: State = { q: Q.identity(), tangent: directions.map(() => zero) };
  const records = [];
  let pitch = 0, tilt = 0, twist = 0;
  function rate({ q, tangent }: State, shape: Shape) {
    const inverse = Q.inverse(q);
    const carried = Q.rotateVector(inverse, momentum);
    const w = shape.solve(V.subtract(carried, shape.relative));
    const dq = Q.multiply(q, { ...w, w: 0 });
    return {
      q: { x: dq.x / 2, y: dq.y / 2, z: dq.z / 2, w: dq.w / 2 },
      tangent: tangent.map((eta, i) => V.subtract(
        shape.solve(V.add(V.cross(carried, eta), Q.rotateVector(inverse, directions[i]!))),
        V.cross(w, eta))),
      spin: Q.rotateVector(q, w),
    };
  }
  function step(base: State, k: State, h: number): State {
    return {
      q: Q.normalize({ x: base.q.x + h * k.q.x, y: base.q.y + h * k.q.y,
        z: base.q.z + h * k.q.z, w: base.q.w + h * k.q.w }),
      tangent: base.tangent.map((v, i) => V.addScaled(v, k.tangent[i]!, h)),
    };
  }
  const x = { x: 1, y: 0, z: 0 }, y = { x: 0, y: 1, z: 0 };
  const tau = 2 * Math.PI;
  // MuJoCo da8449a1 src/engine/engine_forward.c:2163-2173,2198,
  // test/engine/engine_passive_test.cc:5208-5331, classical RK4.
  for (let i = 0; i < table.length; i += 2) {
    const { time, shape } = table[i]!;
    const a = rate(state, shape);
    records.push({ time, q: state.q, spin: a.spin, centre: shape.centre, velocity: shape.velocity });
    if (i + 2 >= table.length) break;
    const mid = table[i + 1]!.shape, end = table[i + 2]!;
    const h = end.time - time;
    const b = rate(step(state, a, h / 2), mid);
    const c = rate(step(state, b, h / 2), mid);
    const d = rate(step(state, c, h), end.shape);
    const sum = (key: keyof Rotation) => a.q[key] + 2 * (b.q[key] + c.q[key]) + d.q[key];
    state = step(state, {
      q: { x: sum("x"), y: sum("y"), z: sum("z"), w: sum("w") },
      tangent: a.tangent.map((v, j) =>
        V.addScaled(V.add(v, d.tangent[j]!), V.add(b.tangent[j]!, c.tangent[j]!), 2)),
    }, h / 6);
    // Unwrap Yeadon's Rx(pitch) Rz(tilt) Ry(twist) at each accepted step.
    const local = Q.multiply(Q.multiply(back, state.q), axes);
    const long = Q.rotateVector(local, y);
    const phi = Math.atan2(long.z, long.y);
    tilt = -Math.asin(Math.max(-1, Math.min(1, long.x)));
    const lateral = Q.rotateVector(local, x);
    const psi = Math.atan2(Math.sin(phi) * lateral.y - Math.cos(phi) * lateral.z,
      lateral.x / Math.cos(tilt));
    pitch = phi + tau * Math.round((pitch - phi) / tau);
    twist = psi + tau * Math.round((twist - psi) / tau);
  }
  // Invert the three instantaneous body axes of the same angle chart.
  const jacobian = state.tangent.map((eta) => {
    const v = Q.rotateVector(back, eta);
    const first = (Math.cos(twist) * v.x + Math.sin(twist) * v.z) / Math.cos(tilt);
    return [first, Math.cos(twist) * v.z - Math.sin(twist) * v.x,
      v.y + Math.sin(tilt) * first] as const;
  });
  return { records, jacobian, pitch, tilt, twist };
}
