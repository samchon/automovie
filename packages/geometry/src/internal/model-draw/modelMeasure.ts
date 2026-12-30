import type { IAutoMovieModelDeclaration, IAutoMovieModelDistance } from "@automovie/interface";

import { atan2Binary64, cosBinary64, hypotBinary64, sinBinary64 } from "../binary64/binary64Operations";
import type { IModelMeasure } from "./IModelMeasure";

export function modelMeasure(
  law: IAutoMovieModelDistance | IAutoMovieModelDeclaration.ITriangle,
  read: (name: string) => IModelMeasure,
): IModelMeasure {
  if (law.type !== "distance") return triangle(law, read);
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

function triangle(
  law: IAutoMovieModelDeclaration.ITriangle,
  read: (name: string) => IModelMeasure,
): IModelMeasure {
  const side = read(
    law.type === "offset" ? law.distance :
    law.type === "projection" ? law.length :
    law.type === "incline" ? law.projection : law.rise,
  );
  const { unit, value } = side;
  if (unit !== "m" && unit !== "")
    throw new RangeError("Triangle sides must be lengths or ratios.");
  if (law.type === "offset" || law.type === "inclination") {
    const other = read(law.type === "offset" ? law.perpendicular : law.run);
    if (other.unit !== unit) throw new RangeError("Triangle sides must have the same unit.");
    if (law.type === "inclination") {
      if (value === 0 && other.value === 0)
        throw new RangeError("A zero displacement has no inclination.");
      return { unit: "degrees", value: atan2Binary64(value, other.value) * (180 / Math.PI) };
    }
    const height = Math.abs(other.value);
    if (value < 0) throw new RangeError("Distance cannot be negative.");
    if (value < height)
      return { unit, value: 0, missed: "The perpendicular offset exceeds the distance." };
    if (value === height) return { unit, value: 0 };
    // Factor the difference of squares before scaling to retain a near-tangent gap.
    const offset = value * Math.sqrt(((value - height) / value) * (1 + height / value));
    return { unit, value: law.sense === "positive" ? offset : -offset };
  }
  const angle = read(law.angle);
  if (angle.unit !== "degrees") throw new RangeError("Inclination must be in degrees.");
  const degrees = angle.value % 360;
  const radians = degrees * (Math.PI / 180);
  const along = law.type !== "run" && law.axis === "along";
  const factor = along
    ? Math.abs(degrees % 180) === 90 ? 0 : cosBinary64(radians)
    : degrees % 180 === 0 ? 0 : sinBinary64(radians);
  if (law.type === "projection") return { unit, value: value * factor };
  if (factor === 0) throw new RangeError("This inclination does not determine a unique length.");
  if (law.type === "incline") return { unit, value: value / factor };
  if (Math.abs(degrees % 180) === 90) return { unit, value: 0 };
  return { unit, value: value * cosBinary64(radians) / factor };
}
