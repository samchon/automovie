import type {
  IAutoMovieModelBend,
  IAutoMovieTransform,
} from "@automovie/interface";

import {
  pinnedElasticaCurvature,
  preparePinnedElasticaParameter,
} from "../elastic-curves/pinnedElastica";
import type { IModelForm } from "../model-form/IModelForm";
import { primitiveForm } from "../model-form/primitiveForm";
import { compose, facing, identity } from "../rigid-transforms/transform";

/** Discretize the bending length while retaining the straight extension in the fixed end. */
export function bendModel(spec: IAutoMovieModelBend, bar: IModelForm): {
  spec: IAutoMovieModelBend;
  forms: readonly IModelForm[];
  pivot: IAutoMovieTransform;
  step: number;
  height: number;
  travel: number;
} {
  const { geometry } = bar;
  if (geometry.type !== "primitive" || geometry.shape.type !== "cylinder")
    throw new RangeError("Only a straight bar with flat ends can bend");
  const { height } = geometry.shape;
  const { about, length, longest, shortest, halvings } = spec;
  // Own bend axis norm can overflow binary64 on huge components.
  if (
    Math.hypot(about.x, about.z) <= 0 ||
    Math.hypot(about.x, about.y, about.z) === Infinity
  )
    throw new RangeError("The bend axis must be independent of the bar");
  if (!spec.id || length <= 0 || length > height || longest <= 0 ||
    shortest <= 0 || shortest >= 1 || halvings < 0 || halvings > 0xffffffff || !Number.isInteger(halvings))
    throw new RangeError("Invalid bending length, shortening or subdivision");
  const pivot = facing({ x: 0, y: 0, z: 0 }, about, { x: 0, y: 1, z: 0 });
  let count: number = 1;
  for (let i: number = 0; i < halvings && length / count > longest; ++i) {
    count *= 2;
    if (count > 0xffffffff)
      throw new RangeError("Bending links exceed array capacity");
  }
  const step: number = length / count;
  const parameter: number = preparePinnedElasticaParameter()(shortest);
  // Turning angle is integrated curvature. Each pin represents one equal interval of the bend.
  const travel: number = pinnedElasticaCurvature(parameter, length) *
    step *
    (180 /
    Math.PI);
  // Own curvature integration product can overflow binary64.
  if (travel <= 0 || travel === Infinity)
    throw new RangeError("Unrepresentable hinge travel");
  const forms: IModelForm[] = [];
  const link = count === 1
    ? bar
    : primitiveForm({ ...geometry.shape, height: step });
  for (let i: number = 0; i < count; ++i) {
    const tail = i === count - 1 && length < height;
    const size = tail ? height - i * step : step;
    const form = tail && count > 1
      ? primitiveForm({ ...geometry.shape, height: size })
      : link;
    const y: number = i * step + (size - height) / 2;
    forms.push({
      ...form,
      frame: compose(bar.frame, {
        ...identity(),
        translation: { x: 0, y, z: 0 },
      }),
    });
  }
  return { spec, forms, pivot, step, height, travel };
}
