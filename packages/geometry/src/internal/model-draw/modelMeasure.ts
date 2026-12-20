import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { ellipseAxes } from "../model-form/ellipseAxes";
import { courseShare } from "../model-runtime/courseShare";
import { secondKind } from "../special-functions/ellipticIntegrals/secondKind";
import type { IModelMeasure } from "./IModelMeasure";

export function modelMeasure(
  law: IAutoMovieModelDeclaration.IMeasure,
  read: (name: string) => IModelMeasure,
): IModelMeasure {
  if (law.type === "distance") {
    const offsets: IModelMeasure[] = law.offsets.map(read);
    const unit = offsets[0]!.unit;
    if ((unit !== "m" && unit !== "") || offsets.some((offset: IModelMeasure) => offset.unit !== unit))
      throw new RangeError("Distance requires lengths or ratios of one unit");
    return { unit, value: Math.hypot(...offsets.map((offset: IModelMeasure): number => offset.value)) };
  }
  if (law.type === "incline") {
    const run: IModelMeasure = read(law.run);
    const angle: IModelMeasure = read(law.angle);
    if (run.unit !== "m" || !(run.value > 0) || angle.unit !== "degrees" || !(Math.abs(angle.value) < 90))
      throw new RangeError("Incline requires a positive run and pitch strictly inside a quarter turn");
    return { unit: "m", value: run.value / Math.cos(angle.value * (Math.PI / 180)) };
  }
  if (law.type === "octave") {
    const length: IModelMeasure = read(law.length);
    if (length.unit !== "m" || !(length.value > 0))
      throw new RangeError("An octave requires a positive course length in metres");
    if (!Number.isInteger(law.step) || law.step < 0 || law.step > 0xffff_ffff)
      throw new RangeError("An octave stop requires an unsigned 32-bit step");
    const value: number = length.value * courseShare(law.step, law.step + 1, law);
    if (law.step > 0 && !(value > 0 && value < length.value))
      throw new RangeError("The octave stop rounds to a course endpoint");
    return { value, unit: "m" };
  }
  if (law.type === "projection") {
    const length: IModelMeasure = read(law.length);
    const angle: IModelMeasure = read(law.angle);
    if (length.unit !== "m" || angle.unit !== "degrees")
      throw new RangeError("Projection requires metres and degrees");
    return { unit: "m", value: length.value * Math.cos((angle.value % 360) * (Math.PI / 180)) };
  }
  if (law.type === "ellipse-complement") {
    const x: IModelMeasure = read(law.x);
    const perimeter: IModelMeasure = read(law.perimeter);
    if (x.unit !== "m" || perimeter.unit !== "m")
      throw new RangeError("The ellipse perimeter and X radius must both be in metres");
    const { y } = ellipseAxes({ radii: { x: x.value, perimeter: perimeter.value } });
    return { value: y, unit: "m" };
  }
  const girth: IModelMeasure = read(law.girth);
  const across: IModelMeasure = read(law.across);
  const along: IModelMeasure = read(law.along);
  if (girth.unit !== "m" || across.unit !== along.unit || !(Math.min(girth.value, across.value, along.value) > 0))
    throw new RangeError("An ellipse needs positive girth in metres and commensurate positive weights");
  // One quadrant integrates sqrt(a² cos²(t) + b² sin²(t)) for a >= b.
  // The retained Cephes ellpe takes the parameter m, not the modulus.
  const a: number = Math.max(across.value, along.value);
  const ratio: number = Math.min(across.value, along.value) / a;
  const major: number = girth.value / (4 * secondKind(1 - ratio * ratio));
  const value: number = major * ((law.axis === "across" ? across.value : along.value) / a);
  if (!(value > 0)) throw new RangeError("Unrepresentable ellipse radius");
  return { value, unit: "m" };
}
