import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISurfacePoints } from "../motion-measuring/ISurfacePoints";
import { anchorFrame } from "../motion-measuring/anchorFrame";
import { composePlaces } from "../motion-measuring/composePlaces";
import { findSite } from "../motion-measuring/findSite";
import { seeRound } from "../motion-measuring/seeRound";
import type { PinnedFrame } from "../surface-touch/PinnedFrame";
import type { IRollingPair } from "./IRollingPair";

/**
 * Find which of two surfaces that meet is round, `null` where neither is, or say what is
 * missing.
 *
 * A site that rolls about an axis turns about its own origin, through which that axis runs.
 * Any other round surface turns about the middle of its points, which is the centre of a ball.
 */
export function seePair(
  staging: IAutoMovieResolvedStaging,
  a: IAutoMovieResolvedFrame,
  b: IAutoMovieResolvedFrame,
): IRollingPair | string | null {
  const seen = seeRound({ staging }, a, b);
  if (seen === null) return null;
  if ("type" in seen) return `It needs a ${seen.missing}.`;
  const { surface, first, touch } = seen;
  const [flat, round]: readonly (PinnedFrame | null)[] = [
    anchorFrame(seen.flat),
    anchorFrame(seen.round),
  ];
  if (!flat || !round)
    return "It needs two frames that links or the world carry.";
  const on = surface.rolls === null
    ? null
    : findSite(staging.bodies[round.body]!.rig, round.site).on;
  const axle = on?.type === "link" ? on.frame : round.pin;
  if (on && !axle) return "The rolling site needs a fixed origin and attitude on one link.";
  const { add, scale, subtract } = AutoMovieGeometryVector3;
  const { transform } = round;
  const pivot: IAutoMovieVector3 = !axle
    ? scale(surface.points.reduce(add), 1 / surface.points.length)
    : AutoMovieGeometryQuaternion.rotateVector(
        AutoMovieGeometryQuaternion.inverse(transform.rotation),
        subtract(axle.position, transform.position),
      );
  const moved: ISurfacePoints = {
    ...surface,
    points: surface.points.map((point: IAutoMovieVector3): IAutoMovieVector3 =>
      subtract(point, pivot),
    ),
  };
  return {
    flat, pivot, surface: moved, first,
    // The upper surface never is a ground, so its axes are those of its frame.
    touch: touch && { ...touch, over: { ...touch.over, at: touch.over.at && { ...touch.over.at, position: subtract(touch.over.at.position, pivot) } } },
    round: { ...round, transform: composePlaces(transform, { position: pivot, rotation: AutoMovieGeometryQuaternion.identity() }) },
  };
}
