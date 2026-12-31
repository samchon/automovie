import type { IModelForm } from "../model-form/IModelForm";
import { remainingMatter } from "../model-runtime/remainingMatter";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { multiply } from "../rotation/quaternion/multiply";

/**
 * What a cover is made of: the forms it ends at less the forms that it lies on, in the frame
 * of the part. `null` when either has no form, which has been told where it was made.
 */
export function coverMatter(
  outside: readonly IModelForm[],
  inside: readonly IModelForm[],
): ReturnType<typeof remainingMatter> | null {
  if (outside.length === 0 || inside.length === 0) return null;
  return remainingMatter(outside.map(placed), inside.map(placed));
}

function placed(
  { frame: { translation, rotation }, volume, centroid, unit, inertiaRotation }: IModelForm,
): ReturnType<typeof remainingMatter> {
  return {
    volume,
    centroid: preparePoint({ position: translation, rotation })(centroid),
    unit,
    inertiaRotation: multiply(rotation, inertiaRotation),
  };
}
