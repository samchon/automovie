import { formCapacityFailure } from "../form-geometry/formCapacityFailure";
import { FormFailure } from "../model-form/FormFailure";

/** Refuse a growth that no mesh can hold. */
export function holdGrowthSize(vertices: number, indices: number): void {
  const failure = formCapacityFailure(vertices, indices, {
    vertices: 0xffffffff,
    indices: 0xffffffff,
  });
  if (failure) throw new FormFailure("model.growth", failure.errors);
}
