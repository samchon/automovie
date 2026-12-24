import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieGeometryMath, AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";

import type { ITrackEnd } from "../motion-measuring/ITrackEnd";
import type { ITrackSpan } from "../motion-measuring/ITrackSpan";
import { spanTrack } from "../motion-measuring/spanTrack";
import type { ITurningChain } from "./ITurningChain";

/**
 * Hinges one after the other whose angles are drawn cubics, on a root that slides along
 * drawn cubics.
 *
 * The rates of a chain are bounded by those of its angles: a hinge that turns by `w`
 * carries every point behind it, and the n-th rate of a product of rotations is at most
 * the n-th complete Bell polynomial of the sums of the rates of the angles.
 *
 * @param draw Numbers from 0 to 1.
 * @param size Greatest length of one link, metres.
 */
export function drawTurningChain(draw: () => number, hinges: number, size: number): ITurningChain {
  const { add, create, cross, length, normalize, scale } = AutoMovieGeometryVector3;
  const cubic = (most: number): readonly number[] => Array.from({ length: 4 }, () => most * (draw() - 0.5));
  const direction = (): IAutoMovieVector3 => {
    const v: IAutoMovieVector3 = create(draw() - 0.5, draw() - 0.5, draw() - 0.5);
    return length(v) > 0.05 ? normalize(v) : create(0, 1, 0);
  };
  const root: readonly (readonly number[])[] = [cubic(size), cubic(size), cubic(size)];
  const joints = Array.from({ length: hinges }, () => ({ axis: direction(), link: scale(direction(), size * draw()), angle: cubic(4) }));
  const value = ([a, b, c, d]: readonly number[], t: number): number => a! + t * (b! + t * (c! + t * d!));
  const rate = ([, b, c, d]: readonly number[], t: number): number => b! + t * (2 * c! + 3 * t * d!);

  const read = (second: number): ITrackEnd => {
    let turned: IAutoMovieQuaternion = AutoMovieGeometryQuaternion.identity();
    let place: IAutoMovieVector3 = create(value(root[0]!, second), value(root[1]!, second), value(root[2]!, second));
    let speed: IAutoMovieVector3 = create(rate(root[0]!, second), rate(root[1]!, second), rate(root[2]!, second));
    let turning: IAutoMovieVector3 = create(0, 0, 0);
    for (const { axis, link, angle } of joints) {
      turning = add(turning, scale(AutoMovieGeometryQuaternion.rotateVector(turned, axis), rate(angle, second)));
      const half: number = value(angle, second) / 2;
      const s: number = AutoMovieGeometryMath.sin(half);
      turned = AutoMovieGeometryQuaternion.multiply(turned, {
        x: s * axis.x, y: s * axis.y, z: s * axis.z, w: AutoMovieGeometryMath.cos(half),
      });
      const arm: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(turned, link);
      place = add(place, arm);
      speed = add(speed, cross(turning, arm));
    }
    const axes: readonly IAutoMovieVector3[] = [create(1, 0, 0), create(0, 1, 0), create(0, 0, 1)].map((one) =>
      AutoMovieGeometryQuaternion.rotateVector(turned, one),
    );
    const flat = (list: readonly IAutoMovieVector3[]): Float64Array => Float64Array.from(list.flatMap(({ x, y, z }) => [x, y, z]));
    return { place: flat([place]), placeRate: flat([speed]), axes: flat(axes), axesRate: flat(axes.map((one) => cross(turning, one))) };
  };

  // Greatest first, second and third rate of a cubic over a span.
  const most = (one: readonly number[], start: number, end: number): readonly number[] => {
    const [, , c, d] = one;
    const at: number[] = [start, end];
    const turn: number = d === 0 ? start : -c! / (3 * d!);
    if (turn > start && turn < end) at.push(turn);
    return [
      Math.max(...at.map((t) => Math.abs(rate(one, t)))),
      Math.max(Math.abs(2 * c! + 6 * d! * start), Math.abs(2 * c! + 6 * d! * end)),
      Math.abs(6 * d!),
    ];
  };
  const bell = ([x, y, z]: readonly number[]): readonly number[] => [
    x!,
    x! * x! + y!,
    x! * (x! * x! + 3 * y!) + z!,
    x! * x! * (x! * x! + 6 * y!) + 4 * x! * z! + 3 * y! * y!,
  ];
  const span = (start: number, end: number): ITrackSpan => {
    let sums: readonly number[] = [0, 0, 0];
    const roots: readonly (readonly number[])[] = root.map((one) => most(one, start, end));
    const place: Float64Array = Float64Array.from([0, 1, 2, 3], (order) =>
      order === 3 ? 0 : Math.sqrt(roots.reduce((sum, one) => sum + one[order]! ** 2, 0)),
    );
    for (const { link, angle } of joints) {
      const next: readonly number[] = most(angle, start, end);
      sums = sums.map((one, order) => one + next[order]!);
      bell(sums).forEach((one, order) => {
        place[order] = place[order]! + length(link) * one;
      });
    }
    return spanTrack(read(start), read(end), end - start, { place, axes: Float64Array.from(bell(sums)) });
  };
  return { read, span };
}
