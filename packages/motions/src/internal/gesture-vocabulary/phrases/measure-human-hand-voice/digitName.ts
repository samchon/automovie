import type { Surface as MeasureHumanHandVoiceSurface } from "./Surface";

export function digitName(surface: MeasureHumanHandVoiceSurface): string {
  return surface[0]!.toUpperCase() + surface.slice(1, -3);
}
