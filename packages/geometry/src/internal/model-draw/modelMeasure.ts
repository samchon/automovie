import type { IAutoMovieModelDistance } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import type { IModelMeasure } from "./IModelMeasure";

export function modelMeasure(
  law: IAutoMovieModelDistance,
  read: (name: string) => IModelMeasure,
): IModelMeasure {
  const first: IModelMeasure = read(law.offsets[0]!);
  const unit = first.unit;
  if (unit !== "m" && unit !== "")
    throw new RangeError("Distance requires lengths or ratios of one unit");
  let total: number = hypotBinary64(0, first.value);
  for (let i: number = 1; i < law.offsets.length; ++i) {
    const offset: IModelMeasure = read(law.offsets[i]!);
    if (offset.unit !== unit)
      throw new RangeError("Distance requires lengths or ratios of one unit");
    total = hypotBinary64(total, offset.value);
  }
  return { unit, value: total };
}
