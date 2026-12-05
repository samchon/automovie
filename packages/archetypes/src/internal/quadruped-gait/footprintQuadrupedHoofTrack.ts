import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import type { IQuadrupedHoofTrackStance } from "./IQuadrupedHoofTrackStance";

/**
 * The world point a stance plants its hoof at.
 * Parameter rest: Neutral hoof endpoint in model metres.
 * Parameter support: The stance.
 * Parameter under: The model fore-aft position the hoof is centred toward: the
 * proximal attachment's less the fetlock's lead on the hoof, so the
 * fetlock, which the limb's reach holds, travels centred under the
 * attachment; the neutral hoof's when absent.
 * Returns: The world footprint before any authored surface is applied.
 */
export function footprintQuadrupedHoofTrack(
  rest: IAutoMovieVector3,
  support: IQuadrupedHoofTrackStance,
  under: number = rest.z,
): IAutoMovieVector3 {
  const reach: number = Math.abs(support.travel) / 2;
  const z: number =
    rest.z + Math.max(-reach, Math.min(reach, under - rest.z));
  // A crossing leg's neutral point moves toward the figure's side; its partner, on that side, keeps its own.
  const x: number =
    support.across !== undefined &&
    Math.sign(rest.x) === -support.across.toward
      ? rest.x + support.across.toward * support.across.shift
      : rest.x;
  if (support.lifted === undefined)
    return AutoMovieArchetypeFrame.point(support.landed.placement, {
      x,
      y: 0,
      z: z + support.travel / 2,
    });
  const neutral: IAutoMovieVector3 = { x, y: 0, z };
  const point: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(
    AutoMovieArchetypeFrame.point(support.landed.placement, neutral),
    AutoMovieArchetypeFrame.point(support.lifted, neutral),
  )(0.5);
  return { ...point, y: support.landed.placement.translation.y };
}
