import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeSelfieStick } from "../../models/props/equipment/AutoMovieArchetypeSelfieStick";
import { quantity } from "../authored-measures/quantity";
import { drawSprungClamp } from "../prop-detail/drawSprungClamp";

type Dimension = AutoMovieArchetypeSelfieStick.Dimension;

/** The phone clamp on a selfie stick's head. */
export function drawSelfieClamp(): AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"] {
  return drawSprungClamp<Dimension>({
    width: quantity("clampWidth"),
    depth: quantity("clampDepth"),
    thickness: quantity("jawThickness"),
    opening: quantity("clampHeight"),
    travel: quantity("clampTravel"),
    backWidth: quantity("backWidth"),
  });
}
