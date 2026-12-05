import type { IAutoMovieTransform, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import { releaseQuadrupedSwingChord } from "./releaseQuadrupedSwingChord";

import type { IQuadrupedHoofTrackStance } from "./IQuadrupedHoofTrackStance";
import type { QuadrupedHoofTrackAnchor } from "./QuadrupedHoofTrackAnchor";
import { footprintQuadrupedHoofTrack } from "./footprintQuadrupedHoofTrack";

/** Prepare the committed stance's foothold, including any authored surface. */
export function prepareAnchorQuadrupedHoofTrack(
  rest: IAutoMovieVector3,
  stance: IQuadrupedHoofTrackStance,
  under: number,
  worldAnchors: boolean,
  footing: AutoMovieArchetypeQuadrupedFooting.IPlan | undefined,
  clear: (point: IAutoMovieVector3) => IAutoMovieVector3,
): QuadrupedHoofTrackAnchor {
  if (!worldAnchors && footing === undefined) {
    const reach: number = Math.abs(stance.travel) / 2;
    const local: number =
      rest.z + Math.max(-reach, Math.min(reach, under - rest.z));
    return {
      kind: "straight",
      local,
      progress: stance.landed.progress,
      travel: stance.travel,
    };
  }
  const landed: IAutoMovieTransform = stance.landed.placement;
  const foot: IAutoMovieVector3 = clear(footprintQuadrupedHoofTrack(rest, stance, under));
  let ground: AutoMovieArchetypeQuadrupedFooting.ILanding | undefined;
  try {
    ground = footing?.landing(foot, landed.rotation);
  } catch (error) {
    // Missing terrain refuses when a read actually needs this foothold.
    if (error instanceof AutoMovieArchetypeRefusal)
      return { kind: "uncovered", refusal: error };
    throw error;
  }
  return {
    kind: "world",
    point: ground?.point ?? foot,
    rotation: ground?.rotation ?? landed.rotation,
    landed,
    released: releaseQuadrupedSwingChord(stance),
    ground,
  };
}
