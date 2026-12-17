import type { Surface as MeasureHumanHandVoiceSurface } from "./Surface";

/** Map a digit surface to its digit's tip. */
export function tipOf(
  surface: MeasureHumanHandVoiceSurface,
): MeasureHumanHandVoiceSurface {
  return `${surface.slice(0, -3)}Tip` as MeasureHumanHandVoiceSurface;
}
