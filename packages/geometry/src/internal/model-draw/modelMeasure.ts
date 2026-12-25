import type { IAutoMovieModelDistance } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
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
    value: offsets.reduce(
      (total: number, offset: IModelMeasure): number =>
        hypotBinary64(total, offset.value),
      0,
    ),
  };
}
