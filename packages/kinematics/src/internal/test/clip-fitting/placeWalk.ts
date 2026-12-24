import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IWalk } from "./IWalk";
import { heightOfWalk } from "./heightOfWalk";

/**
 * One leg of the walker at a second, by the triangle of its links.
 *
 * A foot stands for a part of the period while the carrier passes over it, and swings on
 * a sine arc between. Its speed over the ground is 0 at both ends of the swing.
 */
export function placeWalk(walk: IWalk, leg: IWalk.ILeg, second: number): IWalk.IPlace {
  const { speed, period, duty, lift } = walk;
  const { upper, lower } = leg;
  const turns: number = second / period - leg.phase;
  const phase: number = turns - Math.floor(turns);
  const stands: boolean = phase < duty;
  const share: number = (phase - duty) / (1 - duty);
  const reach: number = speed * duty * period;
  const z: number = stands
    ? reach / 2 - speed * phase * period
    : -reach / 2 + reach * (share - Math.sin(2 * Math.PI * share) / (2 * Math.PI * duty));
  const height: number = 0.9 * (upper + lower) - (stands ? 0 : lift * Math.sin(Math.PI * share) ** 2);
  const along: number = Math.hypot(z, height);
  const inner: number = Math.acos((upper ** 2 + along ** 2 - lower ** 2) / (2 * upper * along));
  const middle: number = Math.PI - Math.acos((upper ** 2 + lower ** 2 - along ** 2) / (2 * upper * lower));
  const first: number = Math.atan2(-z, height) - leg.ahead * inner;
  const hip: IAutoMovieVector3 = { x: leg.hip.x, y: heightOfWalk(walk) + leg.hip.y, z: leg.hip.z + speed * second };
  return {
    stands,
    first: (first * 180) / Math.PI,
    second: (leg.ahead * middle * 180) / Math.PI,
    places: [
      hip,
      { x: hip.x, y: hip.y - upper * Math.cos(first), z: hip.z - upper * Math.sin(first) },
      { x: hip.x, y: hip.y - height, z: hip.z + z },
    ],
  };
}
