import type { IAutoMovieFilmView } from "@automovie/interface";

// Filament 4955d40315e8 PostProcessManager.cpp:1887–1964. Stay in sensor
// millimetres and omit render-target scaling and artistic multipliers.
export function blurDiameter(view: Pick<IAutoMovieFilmView, "focus" | "lens" | "pupilDiameter">,
  depth: number): number | null {
  const f: number = view.lens.focalLength;
  const focus: number = view.focus * 1000;
  if (!(focus > f && Number.isFinite(focus) && depth > 0 && Number.isFinite(depth))) return null;
  const diameter: number = view.pupilDiameter * f / (focus - f) * Math.abs(1 - view.focus / depth);
  return Number.isFinite(diameter) ? diameter : null;
}
