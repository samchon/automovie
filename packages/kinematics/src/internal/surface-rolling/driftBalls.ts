import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPlaceState } from "../least-work/IPlaceState";
import type { IRoundTouch } from "../surface-touch/IRoundTouch";
import type { ITouchPair } from "../surface-touch/ITouchPair";
import { meetRound } from "../surface-touch/meetRound";
import type { IRoundDrift } from "./IRoundDrift";
import { levelSpeed } from "./levelSpeed";
import { materialSpeed } from "./materialSpeed";

/**
 * Read where a ball touches another ball and how fast that place travels over each of them.
 *
 * The normal joins both middles, so it turns by the part of their relative velocity square to it, divided by
 * their distance. Balls about one middle touch in no direction of their own.
 *
 * @param from The frame of the upper ball with its velocity, seen from the frame of the lower one.
 * @param radii Radius of the lower and of the upper ball, metres.
 */
export function driftBalls(
  pair: ITouchPair,
  over: Parameters<typeof meetRound>[1],
  from: IPlaceState,
  [below, above]: readonly [number, number],
): IRoundDrift {
  const { add, addScaled, cross, scale, subtract } = AutoMovieGeometryVector3;
  const { arm, up, distance }: IRoundTouch = meetRound(pair, over, from.at);
  const place: IAutoMovieVector3 = add(from.at.position, arm);
  const passes: IAutoMovieVector3 = materialSpeed(from, place);
  const at = { place, up, passes };
  const span: number = distance + below + above;
  if (span <= 0)
    return { ...at, along: null, reason: "Both balls lie about one middle, so they touch in no single direction." };
  const middle: IAutoMovieVector3 = add(
    from.velocity.linear,
    cross(
      scale(from.velocity.angular, AutoMovieGeometryMath.radians(1)),
      addScaled(arm, up, above),
    ),
  );
  // The place keeps the share of the way from the lower middle to the upper one.
  const runs: IAutoMovieVector3 = scale(middle, (span - above) / span);
  return {
    ...at,
    along: [levelSpeed(runs, up), levelSpeed(subtract(runs, passes), up)],
    error: 0,
  };
}
