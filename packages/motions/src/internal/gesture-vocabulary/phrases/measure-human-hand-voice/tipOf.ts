import type { Surface as MeasureHumanHandVoiceSurface } from "./Surface";

export function tipOf(surface: MeasureHumanHandVoiceSurface): MeasureHumanHandVoiceSurface {
  return `${surface.slice(0, -3)}Tip` as MeasureHumanHandVoiceSurface;
}
