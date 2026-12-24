import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryNaturalSpline as Spline,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { IPressureSpan } from "../human-gait/IPressureSpan";

/** A knot moves a spline by 0.27 as much at each further knot, so eight mirrored rows leave 3e-5. */
const MIRRORED = 8;
/** Seconds between two rows of the balance, a quarter of a film frame. */
const ROW = 1 / 96;
/**
 * Find how far a walking pelvis must leave its pendulum to press where it should.
 *
 * The pendulum keeps its height and weighs a leg by its ankle alone. The posed
 * body bends its knees and rises over each foot. With its true mass centre c the
 * pressure p obeys `c'' = (g + y'') (c - p) / y`, a tridiagonal system over
 * evenly spaced rows for the path of the centre. Both ends rest, which the shifts
 * of the first and the last pressure bring about.
 *
 * @reference Kagami et al., "A fast dynamically equilibrated walking trajectory
 * generation method of humanoid robot", Autonomous Robots 12, 2002, 71-82.
 * @param props.spans The pressure in order without gaps, on the floor.
 * @param props.pelvis The pelvis on the pendulum.
 * @param props.centre The mass centre of the body posed about a pelvis.
 */
export function prepareWalkBalance(props: {
  readonly spans: readonly IPressureSpan[];
  readonly pelvis: (second: number) => Vector;
  readonly centre: (second: number, pelvis: Vector) => Vector;
}): { read: (second: number) => { position: Vector; velocity: Vector }; least: Vector; most: Vector } {
  const { spans, pelvis, centre } = props;
  const begin: number = spans[0]!.start, end: number = spans.at(-1)!.end;
  const rows: number = Math.max(2, Math.ceil((end - begin) / ROW));
  const step: number = (end - begin) / rows;
  const times: number[] = Array.from(
    { length: rows + 1 },
    (_, i) => begin + i * step,
  );
  const floor: Vector[] = [];
  const shares: [first: number, last: number][] = [];
  let k = 0;
  for (const time of times) {
    while (k < spans.length - 1 && time >= spans[k]!.end) ++k;
    const { start, end: stop, from, to } = spans[k]!;
    floor.push(V.prepareLerp(from, to)((time - start) / (stop - start)));
    shares.push([k === 0 ? 1 : 0, k === spans.length - 1 ? 1 : 0]);
  }
  const offset: Vector[] = times.map(() => ({ x: 0, y: 0, z: 0 }));
  const placed: Vector[] = times.map(pelvis);
  for (let round = 0; round < ROUNDS; ++round) {
    const masses: Vector[] = times.map((time, i) =>
      centre(time, V.add(placed[i]!, offset[i]!)),
    );
    const stiffness: number[] = masses.map(({ y }, i) => {
      const rise: number = i === 0 || i === rows
        ? 0
        : (masses[i - 1]!.y - 2 * y + masses[i + 1]!.y) / step / step;
      return step * step * (Gravity.STANDARD + rise) / (y - floor[i]!.y);
    });
    for (const axis of ["x", "z"] as const) {
      const rest: number = masses[0]![axis], stop: number = masses[rows]![axis];
      const path: number[] = eliminate(
        stiffness,
        floor.map((p) => p[axis]),
        rest,
        stop,
      );
      const first: number[] = eliminate(
        stiffness,
        shares.map(([share]) => share),
        0,
        0,
      );
      const last: number[] = eliminate(
        stiffness,
        shares.map(([, share]) => share),
        0,
        0,
      );
      // A resting end leaves its place by half a row of its acceleration.
      const leave = (ys: readonly number[], p: number): number => ys[1]! -
        ys[0]! -
        stiffness[0]! / 2 * (ys[0]! -
        p);
      const arrive = (ys: readonly number[], p: number): number => ys[rows -
        1]! -
        ys[rows]! -
        stiffness[rows]! / 2 * (ys[rows]! -
        p);
      const a: number = leave(first, shares[0]![0]), b: number = leave(last, shares[0]![1]), e: number = leave(path, floor[0]![axis]);
      const c: number = arrive(first, shares[rows]![0]), d: number = arrive(last, shares[rows]![1]), f: number = arrive(path, floor[rows]![axis]);
      const scale: number = a * d - b * c;
      const early: number = (b * f -
        d * e) /
        scale, late: number = (c * e -
        a * f) /
        scale;
      for (let i = 0; i <= rows; ++i)
        offset[i]![axis] +=
          path[i]! + early * first[i]! + late * last[i]! - masses[i]![axis];
    }
  }
  // Rows mirrored about both ends hold the spline level there, where the body rests.
  const mirror = Math.min(MIRRORED, rows);
  const mirrored = <T>(
    values: readonly T[],
    reflect: (value: T, about: T) => T,
  ): T[] => [
    ...values.slice(1, mirror + 1).reverse().map((value) => reflect(value, values[0]!)),
    ...values,
    ...values.slice(-mirror - 1, -1).reverse().map((value) => reflect(value, values.at(-1)!)),
  ];
  const knots: number[] = mirrored(times, (time, about) => 2 * about - time);
  const curve = (axis: "x" | "z") => Spline.create(
    knots,
    mirrored(
      offset.map((v) => v[axis]),
      (value) => value,
    ),
  );
  const x = curve("x"), z = curve("z");
  const bound = (pick: (...values: number[]) => number): Vector =>
    ({
      x: pick(...offset.map((v) => v.x)),
      y: 0,
      z: pick(...offset.map((v) => v.z)),
    });
  return {
    least: bound(Math.min), most: bound(Math.max),
    read(second) {
      if (second <= begin || second >= end)
        return { position: V.copy(offset[second <= begin ? 0 : rows]!), velocity: { x: 0, y: 0, z: 0 } };
      const [ox, vx] = Spline.read(x, second), [oz, vz] = Spline.read(z, second);
      return { position: { x: ox, y: 0, z: oz }, velocity: { x: vx, y: 0, z: vz } };
    },
  };
}

/** The legs carry a sixth of what the pelvis moves, so two rounds leave a thirtieth of the first error. */
const ROUNDS = 2;

/** Solve `y[i-1] - (2 + k[i]) y[i] + y[i+1] = -k[i] p[i]` between two held ends (Thomas 1949). */
function eliminate(
  k: readonly number[],
  p: readonly number[],
  first: number,
  last: number,
): number[] {
  const n: number = k.length - 1;
  const upper: number[] = [0], held: number[] = [first];
  for (let i = 1; i < n; ++i) {
    const pivot: number = 2 + k[i]! - upper[i - 1]!;
    upper.push(1 / pivot);
    held.push((k[i]! * p[i]! + held[i - 1]!) / pivot);
  }
  const y: number[] = new Array<number>(n + 1);
  y[n] = last;
  y[0] = first;
  for (let i = n - 1; i > 0; --i) y[i] = held[i]! + upper[i]! * y[i + 1]!;
  return y;
}
