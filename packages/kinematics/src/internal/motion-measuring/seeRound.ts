import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import { standingFrame } from "../least-work/standingFrame";
import type { ITouchPair } from "../surface-touch/ITouchPair";
import { pairSurfaces } from "../surface-touch/pairSurfaces";
import { pinSurface } from "../surface-touch/pinSurface";
import { standTouch } from "../surface-touch/standTouch";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { ISurfacePoints } from "./ISurfacePoints";
import { anchorFrame } from "./anchorFrame";
import { findSite } from "./findSite";
import { pointSurface } from "./pointSurface";

/**
 * Find the round side of two surfaces that meet, or `null` where neither is round.
 *
 * A single point touches wherever it is, so the plane of a frame without a surface serves it.
 */
export function seeRound(
  { staging }: Pick<IMeasureContext, "staging">,
  left: IAutoMovieResolvedFrame,
  right: IAutoMovieResolvedFrame,
  prepared?: ReturnType<typeof pairSurfaces>,
): IRound | IMeasureOpen | null {
  const a = pinSurface(staging, left);
  const b = pinSurface(staging, right);
  for (let frame of [a, b]) {
    while (frame.type === "derived" && frame.rule.type === "offset") frame = frame.of[0]!;
    if (frame.type === "loose" && findSite(staging.bodies[frame.body]!.rig, frame.site).rolls)
      return { type: "open", missing: "rolling site whose origin and attitude stay fixed on one link", halve: false };
  }
  const pair = prepared ?? pairSurfaces(staging, a, b);
  if (pair.type === "flat") return null;
  if (pair.type === "grounds")
    return { type: "open", missing: "side of the relation that is no ground", halve: false };
  if (pair.type === "round") {
    const { first, over, touch } = pair;
    const [flat, round]: readonly [IAutoMovieResolvedFrame, IAutoMovieResolvedFrame] = first
      ? [b, a]
      : [a, b];
    return {
      flat,
      round,
      surface: over,
      first,
      touch: touch && standTouch(touch, standingFrame(staging, flat)),
    };
  }
  const surface = (frame: IAutoMovieResolvedFrame): ISurfacePoints | null => {
    const fixed = anchorFrame(frame);
    return fixed && fixed.body >= 0
      ? pointSurface(staging.bodies[fixed.body]!.rig, fixed)
      : null;
  };
  const [own, other] = [surface(a), surface(b)];
  if ((own?.flat ?? true) && (other?.flat ?? true)) return null;
  const single = (one: ISurfacePoints | null): one is ISurfacePoints => one !== null &&
    one.points.length === 1 &&
    one.radius === 0 &&
    one.disc === null;
  if (own === null && single(other))
    return { flat: a, round: b, surface: other, first: false, touch: null };
  if (other === null && single(own))
    return { flat: b, round: a, surface: own, first: true, touch: null };
  return {
    type: "open",
    missing: "surface on each side of the relation",
    halve: false,
  };
}

/** A surface over a flat one or over any other one. */
interface IRound {
  /** The side in whose axes the touch is read. */
  readonly flat: IAutoMovieResolvedFrame;
  readonly round: IAutoMovieResolvedFrame;

  /** The upper surface in the axes of its frame. */
  readonly surface: ISurfacePoints;

  /** Whether the upper side is the first one of the relation. */
  readonly first: boolean;

  /** Both surfaces, or `null` where the plane of the lower frame stands for its surface. */
  readonly touch: ITouchPair | null;
}
