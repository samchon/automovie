import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPlaceState } from "../least-work/IPlaceState";
import type { IRoundTouch } from "../surface-touch/IRoundTouch";
import { meetRound } from "../surface-touch/meetRound";
import { slipAlong } from "../surface-touch/slipAlong";
import type { IRollingPair } from "./IRollingPair";

/**
 * Find where a round side touches the one from which it is seen, and how fast it slips
 * there.
 *
 * With the arm `d` from the frame to the point of touch, the body's own point there passes
 * the lower side at `v + w x d`.
 */
export function touchRound(
  { surface, first, touch }: Pick<IRollingPair, "surface" | "first" | "touch">,
  { at, velocity }: IPlaceState,
): ITouch {
  const { add, cross, scale } = AutoMovieGeometryVector3;
  const met: IRoundTouch = meetRound(touch, surface, at);
  const axis: IAutoMovieVector3 | null = surface.rolls &&
    AutoMovieGeometryQuaternion.rotateVector(at.rotation, surface.rolls);
  const along: ITouch["along"] = slipAlong(met, axis, first);
  return {
    ...met,
    axis,
    along,
    passes: along(
      add(
        velocity.linear,
        cross(
          scale(velocity.angular, AutoMovieGeometryMath.radians(1)),
          met.arm,
        ),
      ),
    ),
  };
}

/** Where a round side touches the one under it, in the axes of that one. Its arm begins at the point about which the round side turns. */
interface ITouch extends IRoundTouch {
  /** Unit axis about which its site rolls, or `null`. */
  readonly axis: IAutoMovieVector3 | null;

  /** Turns a speed there into `x` and `z` of the relation. */
  readonly along: (speed: IAutoMovieVector3) => readonly [x: number, z: number];

  /** How fast its own point there passes the lower side, `x` and `z` of the relation, metres per second. */
  readonly passes: readonly [x: number, z: number];
}
