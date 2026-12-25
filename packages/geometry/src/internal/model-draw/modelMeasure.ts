import type { IAutoMovieModelDistance } from "@automovie/interface";

import type { IModelMeasure } from "./IModelMeasure";

export function modelMeasure(
  law: IAutoMovieModelDistance,
  read: (name: string) => IModelMeasure,
): IModelMeasure {
  const offsets: IModelMeasure[] = law.offsets.map(read);
  const unit = offsets[0]!.unit;
  if (
    (unit !== "m" &&
    unit !== "") ||
    offsets.some((offset: IModelMeasure) => offset.unit !== unit)
  )
    throw new RangeError("Distance requires lengths or ratios of one unit");
  return {
    unit,
    value: Math.hypot(
      ...offsets.map((offset: IModelMeasure): number => offset.value),
    ),
  };
}
