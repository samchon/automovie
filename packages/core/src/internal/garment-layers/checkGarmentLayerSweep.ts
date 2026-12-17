import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieCoreGarmentLayers as Layers } from "../../garment/AutoMovieCoreGarmentLayers";
import { garmentContact } from "../garment-contact/garmentContact";
import { layerError } from "./layerError";

/** Check self-contact once per sheet and every unordered pair once, including nonadjacent layers. */
export function checkGarmentLayerSweep(
  input: Layers.ISweep,
): IAutoMovieResult<null, IAutoMovieGeometryError, null> {
  const { layers, budget, timeTolerance, wearer } = input;
  const errors: IAutoMovieGeometryError[] = [];
  const seen = new Set<string>();
  for (const [i, { id, thickness }] of layers.entries()) {
    if (
      !id.trim() ||
      seen.has(id) ||
      !(thickness >= 0 &&
      Number.isFinite(2 * thickness))
    )
      errors.push(layerError(`layers[${i}]`, { id, thickness }, "Use a unique ID and finite nonnegative half-thickness."));
    seen.add(id);
  }
  if (!layers.length)
    errors.push(layerError("layers", [], "Supply a moving sheet."));
  if (errors.length) return { success: false, value: null, errors };
  for (const [i, layer] of layers.entries()) {
    const trial = {
      cloth: layer.motion,
      wearer,
      clearance: layer.thickness,
      selfClearance: 2 * layer.thickness,
      budget,
      timeTolerance,
      activation: 0,
    };
    const result = garmentContact(trial);
    if (!result.success)
      errors.push(...result.errors.map((e) => ({ ...e, path: `layers[${i}].${e.path}` })));
  }
  if (errors.length) return { success: false, value: null, errors };
  for (const [i, layer] of layers.entries())
    for (let j: number = i + 1; j < layers.length; ++j) {
      const other = layers[j]!;
      const result = garmentContact(
        {
          cloth: layer.motion,
          wearer: other.motion,
          clearance: layer.thickness + other.thickness,
          selfClearance: 0,
          budget,
          timeTolerance,
          activation: 0,
        },
        undefined,
        false,
      );
      if (!result.success)
        errors.push(...result.errors.map((e) => ({
          ...e, path: `layers[${i}],layers[${j}]`, value: { cloth: layer.id, other: other.id, witness: e.value },
        })));
    }
  return errors.length
    ? { success: false, value: null, errors }
    : { success: true, value: null };
}
