import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieFrameAimed,
  IAutoMovieResolvedFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFrameRates } from "./IFrameRates";
import type { IRateGround } from "./IRateGround";
import { placeMiddle } from "./placeMiddle";

/**
 * Bound a frame that is turned toward another one, or say what is missing.
 *
 * It stays at the place of the first frame. The direction to the target turns by at most
 * the speed of both origins against each other over their distance. With the least turn the
 * frame follows by that speed and by the turning speed of the first frame, both over the
 * cosine of half the angle that is turned. With an axis that stays upright it follows by
 * the first one alone, over the sine of the angle between the aim and that direction.
 * Distance and angle are read half way and change from there by no more than these speeds
 * allow. The higher rates have no bound here.
 */
export function aimedRates(
  ground: IRateGround,
  frames: readonly IAutoMovieResolvedFrame[],
  [own, target]: readonly [IFrameRates, IFrameRates],
  { axis, upright }: Pick<IAutoMovieFrameAimed, "axis" | "upright">,
): IFrameRates | string {
  const turned = (first: number, higher: number): IFrameRates => ({
    place: own.place,
    turn: Float64Array.of(1, first, higher, higher, higher),
  });
  const speed: number = own.place[1]! + target.place[1]!;
  const spin: number = upright === undefined ? own.turn[1]! : 0;
  if (speed === 0 && spin === 0) return turned(0, 0);

  const middle = placeMiddle(ground, frames);
  if (typeof middle === "string") return middle;
  const { angleBetween, distance, subtract } = AutoMovieGeometryVector3;
  const [from, toward] = [middle[0]!, middle[1]!];
  const half: number = (ground.interval.end - ground.interval.start) / 2;
  const nearest: number = distance(from.position, toward.position) -
    half * speed;
  if (nearest <= 0) return turned(Infinity, Infinity);
  const turning: number = speed / nearest;
  const way: IAutoMovieVector3 = subtract(toward.position, from.position);
  if (upright === undefined) {
    const open: number = angleBetween(AutoMovieGeometryQuaternion.rotateVector(from.rotation, axis), way) +
      half * (turning +
      spin);
    return turned(
      open < Math.PI
        ? (turning + spin) / AutoMovieGeometryMath.cos(open / 2)
        : Infinity,
      Infinity,
    );
  }
  const beside: number = angleBetween(upright.toward, way);
  const [low, high] = [beside - half * turning, beside + half * turning];
  // Between two angles below half a turn the sine is least at one of them.
  const sine: number = low > 0 && high < Math.PI
    ? Math.min(AutoMovieGeometryMath.sin(low), AutoMovieGeometryMath.sin(high))
    : 0;
  return turned(sine > 0 ? turning / sine : Infinity, Infinity);
}
