import type { IAutoMovieMaterialOverlay } from "@automovie/interface";

import type { IViolationAppendRangeSink } from "../validation-diagnostics/IViolationAppendRangeSink";

/**
 * Admit optional overlay lists: their strength and optional numeric factors. How
 * many images one draw samples depends on the device, so the renderer judges it.
 */
export function validateMaterialOverlays(
  overlays: readonly IAutoMovieMaterialOverlay[] | undefined,
  path: string,
  collector: IViolationAppendRangeSink,
): void {
  if (overlays === undefined) return;
  overlays.forEach(
    (overlay: IAutoMovieMaterialOverlay, index: number): void => {
      const at: string = `${path}[${index}]`;
      collector.range(
        `${at}.strength`,
        overlay.strength,
        0,
        1,
        "overlay strength",
      );
      if (overlay.roughness !== undefined)
        collector.range(
          `${at}.roughness`,
          overlay.roughness,
          0,
          1,
          "overlay roughness",
        );
      if (overlay.colorFactor !== undefined)
        for (const channel of ["r", "g", "b"] as const)
          collector.range(
            `${at}.colorFactor.${channel}`,
            overlay.colorFactor[channel],
            0,
            Infinity,
            "overlay colour factor",
          );
      if (overlay.normalScale !== undefined)
        collector.range(
          `${at}.normalScale`,
          overlay.normalScale,
          0,
          Infinity,
          "overlay normal scale",
        );
    },
  );
}
