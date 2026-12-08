import type { Surface as MeasureHumanHandVoiceSurface } from "./Surface";

/** Name a fingertip surface's digit, such as `Index` for `indexTip`. */
export function digitName(surface: MeasureHumanHandVoiceSurface): string {
  return surface[0]!.toUpperCase() + surface.slice(1, -3);
}
