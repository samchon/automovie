import type {
  IAutoMovieGarmentFabric,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import type { AutoMovieCoreGarmentRetention as Retention } from "../../garment/AutoMovieCoreGarmentRetention";
import { validateGarmentFabric } from "../garment-fabric/validateGarmentFabric";
import { yarnStress } from "../garment-fabric/yarnStress";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { advanceBand } from "./advanceBand";

export function prepareGarmentRetention(
  fabric: IAutoMovieGarmentFabric,
  band: Retention.IBand,
): Retention.Result<Retention.IPrepared> {
  const errors: IAutoMovieGeometryError[] = validateGarmentFabric(fabric);
  for (
    const key of
    [
      "length",
      "width",
      "radius",
      "maxStrain",
      "maxClearance",
      "segments",
    ] as const
  ) {
    const value: number = band[key];
    if (!(Number.isFinite(value) && (key === "segments" ? Number.isSafeInteger(value) && value >= 3 :
        key === "maxStrain" || key === "maxClearance" ? value >= 0 : value > 0)))
      errors.push(...refuseGeometry("measurement", "Invalid band parameter", { path: "band." + key, value }).errors);
  }
  if (errors.length) return { success: false, errors, value: null };
  const { radius, length, width, segments } = band;
  const center: number = radius + fabric.thickness / 2;
  const clearance: number = Math.max(0, length / (2 * Math.PI) - center);
  const stretch: number = Math.max(1, 2 * Math.PI * center / length);
  const strain: number = stretch - 1;
  // Compare ratios directly. Subtracting one first can round an exactly
  // admissible 1.1 stretch above the authored 0.1 extension limit.
  if (!(stretch <= 1 + band.maxStrain))
    return refuseGeometry("measurement", "Required band extension exceeds its limit", { path: "band.maxStrain", value: strain });
  if (!(clearance <= band.maxClearance))
    return refuseGeometry("measurement", "Loose band exceeds the available clearance", { path: "band.maxClearance", value: clearance });
  const mass: number = length * width * fabric.density;
  // The resultant on one arc is the difference of its two tangent forces.
  // Its magnitude approaches tension times angle under refinement. The
  // vector sum around the cylinder is zero even under positive pressure.
  const tension: number = width *
    stretch *
    yarnStress(fabric[band.direction], stretch ** 2);
  const radial: number = 2 * segments * tension * Math.sin(Math.PI / segments);
  const pressure: number = tension / (radius * width);
  if (!(mass > 0 && [mass, tension, radial, pressure].every(Number.isFinite)))
    return refuseGeometry("measurement", "Unrepresentable band mass or load");
  return { success: true, value: {
    material: fabric.id, mass, strain, clearance, tension, radial, pressure,
    advance: (
      state: Retention.IState,
      interval: Retention.IInterval,
    ): Retention.Result<Retention.IObservation> =>
      advanceBand(mass, width, radial, state, interval),
  } };
}
