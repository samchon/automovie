import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { ellipseAxes } from "../model-form/ellipseAxes";
import { secondKind } from "../special-functions/ellipticIntegrals/secondKind";
import type { IModelMeasure } from "./IModelMeasure";

export function modelMeasure(
  law: IAutoMovieModelDeclaration.IMeasure,
  read: (name: string) => IModelMeasure,
): IModelMeasure {
  if (law.type === "distance") {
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
  if (law.type === "ellipse-complement") {
    const x: IModelMeasure = read(law.x);
    const perimeter: IModelMeasure = read(law.perimeter);
    if (x.unit !== "m" || perimeter.unit !== "m")
      throw new RangeError("The ellipse perimeter and X radius must both be in metres");
    const { y } = ellipseAxes({
      radii: { x: x.value, perimeter: perimeter.value },
    });
    return { value: y, unit: "m" };
  }
  const girth: IModelMeasure = read(law.girth);
  const across: IModelMeasure = read(law.across);
  const along: IModelMeasure = read(law.along);
  if (
    girth.unit !== "m" ||
    across.unit !== along.unit ||
    Math.min(girth.value, across.value, along.value) <= 0
  )
    throw new RangeError("An ellipse needs positive girth in metres and commensurate positive weights");
  // One quadrant integrates sqrt(a² cos²(t) + b² sin²(t)) for a >= b.
  // The retained Cephes ellpe takes the parameter m, not the modulus.
  const a: number = Math.max(across.value, along.value);
  const ratio: number = Math.min(across.value, along.value) / a;
  const major: number = girth.value / (4 * secondKind(1 - ratio * ratio));
  const value: number = major *
    ((law.axis === "across" ? across.value : along.value) /
    a);
  if (value <= 0) throw new RangeError("Unrepresentable ellipse radius");
  return { value, unit: "m" };
}
