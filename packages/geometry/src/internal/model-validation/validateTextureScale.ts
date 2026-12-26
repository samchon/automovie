import type {
  IAutoMovieConstraintValidation,
  IAutoMovieMaterial,
  IAutoMovieModel,
  IAutoMovieModelPart,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import type { IValidateTextureScaleProps } from "./IValidateTextureScaleProps";

import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import type { ISurfaceSpan } from "./ISurfaceSpan";
import { checkBinding } from "./checkBinding";
import { materialTextureSlots } from "./materialTextureSlots";
import { surfaceSpan } from "./surfaceSpan";

/**
 * Measure mesh UV bounding spans, reject normalized spans over1+1e-9 and warn
 * when repeating surface-metre tile size exceeds the span.
 */
export function validateTextureScale(
  props: IValidateTextureScaleProps,
): IAutoMovieConstraintValidation {
  const out: IAutoMovieViolationCollector =
    new AutoMovieGeometryViolationCollector();
  props.models.forEach((model: IAutoMovieModel, modelIndex: number): void => {
    const materials: Map<string, IAutoMovieMaterial> = new Map(
      model.materials.map(
        (material: IAutoMovieMaterial): [string, IAutoMovieMaterial] => [
          material.id,
          material,
        ],
      ),
    );
    model.parts.forEach(
      (part: IAutoMovieModelPart, partIndex: number): void => {
        const span: ISurfaceSpan | null = surfaceSpan(part);
        if (span === null) return;
        if (part.material === null) return;
        const material: IAutoMovieMaterial | undefined = materials.get(
          part.material,
        );
        if (material === undefined) return;
        for (const { path: slot, reference } of materialTextureSlots(
          material,
        )) {
          checkBinding({
            binding: reference,
            slot: slot.slice(1),
            span,
            part,
            material,
            path: `$input.models[${modelIndex}].parts[${partIndex}]`,
            out,
          });
        }
      },
    );
  });
  return out.toValidation();
}
