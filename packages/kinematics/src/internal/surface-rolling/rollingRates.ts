import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import type { ISurfacePoints } from "../motion-measuring/ISurfacePoints";
import type { ITrackEnd } from "../motion-measuring/ITrackEnd";
import { directSlip } from "../motion-measuring/directSlip";
import { touchSurface } from "../motion-measuring/touchSurface";
import type { IRollingPair } from "./IRollingPair";
import type { IRollingState } from "./IRollingState";
import { turnRound } from "./turnRound";

const UPWARD: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/** Share of the arm to the point of touch below which a turn does not carry that point along the plane. */
const UPRIGHT: number = 1e-12;

/**
 * How fast a round side has to turn beside its own movement to slip as little as it can, and
 * how fast it slips then.
 *
 * With the arm `d` from the frame to the point of touch, the body's own point there passes
 * the plane at `s = v + w x d`. A turn `q` more adds `q x d`. About the axis `a` of its site
 * that is `q' (a x d)`, so `q' = -(s . e) / |e|^2` with `e = a x d` along the plane, and what
 * lies across the way of rolling is left. Without an axis the turn lies along the plane, has
 * no part about the normal and takes all of `s`.
 *
 * @param turns Whether it may turn. If not, all of its speed there is slip.
 */
export function rollingRates({ surface, first }: Pick<IRollingPair, "surface" | "first">, end: ITrackEnd, state: IRollingState, turns: boolean): IRollingState {
  const { add, addScaled, cross, scale } = AutoMovieGeometryVector3;
  const { inverse, multiply, normalize, rotateVector } = AutoMovieGeometryQuaternion;
  const { disc, points, radius, rolls }: ISurfacePoints = surface;
  const attitude: IAutoMovieQuaternion = turnRound(end, rolls, state);
  const arm: IAutoMovieVector3 = addScaled(rotateVector(attitude, touchSurface({ points, disc }, rotateVector(inverse(attitude), UPWARD))), UPWARD, -radius);
  const [x, y, z, w] = state.spin;
  const added: IAutoMovieQuaternion = normalize({ x, y, z, w });
  const axis: IAutoMovieVector3 | null = rolls && rotateVector(attitude, rolls);
  const passed: IAutoMovieVector3 = add({ x: end.placeRate[0]!, y: 0, z: end.placeRate[2]! }, cross(rotateVector(added, turningSpeed(end)), arm));
  const left = (more: IAutoMovieVector3): readonly [x: number, z: number] => directSlip([passed.x + more.x, passed.z + more.z], axis, first);
  const still: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  const rest: IRollingState = { turn: 0, spin: [0, 0, 0, 0], slip: left(still) };
  if (!turns) return rest;

  const small: number = UPRIGHT * AutoMovieGeometryVector3.length(arm);
  if (axis !== null) {
    const { x: ex, z: ez }: IAutoMovieVector3 = cross(axis, arm);
    const square: number = ex * ex + ez * ez;
    if (square <= small * small) return rest;
    const turn: number = -(passed.x * ex + passed.z * ez) / square;
    return { turn, spin: [0, 0, 0, 0], slip: left({ x: turn * ex, y: 0, z: turn * ez }) };
  }
  if (Math.abs(arm.y) <= small) return rest;
  const more: IAutoMovieVector3 = { x: -passed.z / arm.y, y: 0, z: passed.x / arm.y };
  const change: IAutoMovieQuaternion = multiply({ ...scale(more, 0.5), w: 0 }, added);
  return { turn: 0, spin: [change.x, change.y, change.z, change.w], slip: left(cross(more, arm)) };
}

/** The turning velocity of a frame from its axes `d` and their rates: half the sum of `d x d'`, radians per second. */
function turningSpeed({ axes, axesRate }: ITrackEnd): IAutoMovieVector3 {
  const of = (values: Float64Array, at: number): IAutoMovieVector3 => ({ x: values[at]!, y: values[at + 1]!, z: values[at + 2]! });
  const { add, cross, scale } = AutoMovieGeometryVector3;
  return scale([0, 3, 6].map((at: number): IAutoMovieVector3 => cross(of(axes, at), of(axesRate, at))).reduce(add), 0.5);
}
