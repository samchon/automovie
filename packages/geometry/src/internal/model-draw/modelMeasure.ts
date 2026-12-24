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
  if (law.type === "incline") {
    const run: IModelMeasure = read(law.run);
    const angle: IModelMeasure = read(law.angle);
    if (
      run.unit !== "m" ||
      run.value <= 0 ||
      angle.unit !== "degrees" ||
      Math.abs(angle.value) >= 90
    )
      throw new RangeError("Incline requires a positive run and pitch strictly inside a quarter turn");
    return {
      unit: "m",
      value: run.value / Math.cos(angle.value * (Math.PI / 180)),
    };
  }
  if (law.type === "octave") {
    const length: IModelMeasure = read(law.length);
    if (length.unit !== "m" || length.value <= 0)
      throw new RangeError("An octave requires a positive course length in metres");
    if (!Number.isInteger(law.step) || law.step < 0 || law.step > 0xffff_ffff)
      throw new RangeError("An octave stop requires an unsigned 32-bit step");
    const value: number = length.value *
      courseShare(law.step, law.step + 1, law);
    if (law.step > 0 && (value <= 0 || value >= length.value))
      throw new RangeError("The octave stop rounds to a course endpoint");
    return { value, unit: "m" };
  }
  if (law.type === "projection") {
    const length: IModelMeasure = read(law.length);
    const angle: IModelMeasure = read(law.angle);
    if (length.unit !== "m" || angle.unit !== "degrees")
      throw new RangeError("Projection requires metres and degrees");
    return {
      unit: "m",
      value: length.value * Math.cos((angle.value % 360) * (Math.PI / 180)),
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
  if (law.type === "dome-radius") {
    const height: IModelMeasure = read(law.height);
    if (
      height.unit !== "m" ||
      height.value <= 0 ||
      law.from < -90 ||
      law.to > 90 ||
      law.from >= law.to
    )
      throw new RangeError("A dome needs a positive height in metres between two rising latitudes");
    const rise: number = Math.sin(law.to * (Math.PI / 180)) -
      Math.sin(law.from * (Math.PI / 180));
    return { unit: "m", value: height.value / rise };
  }
  if (law.type === "inscribed-side") {
    const diameter: IModelMeasure = read(law.diameter);
    if (diameter.unit !== "m" || diameter.value <= 0 || law.ratio <= 0)
      throw new RangeError("An inscribed rectangle needs a positive diameter in metres and a positive ratio");
    return { unit: "m", value: diameter.value / Math.hypot(1, law.ratio) };
  }
  if (law.type === "polygon-area") {
    const radius: IModelMeasure = read(law.radius);
    if (
      radius.unit !== "m" ||
      radius.value <= 0 ||
      !Number.isInteger(law.sides) ||
      law.sides < 3
    )
      throw new RangeError("A polygon needs a positive radius in metres and at least three sides");
    return {
      unit: "m2",
      value: law.sides / 2 * radius.value * radius.value * Math.sin(2 * Math.PI / law.sides),
    };
  }
  if (law.type === "run-length") {
    let value: number = 0;
    for (const name of law.straights) value += run(name);
    for (const { radius, sweep } of law.arcs) {
      if (sweep < 0)
        throw new RangeError("An arc cannot sweep a negative angle");
      value += run(radius) * (sweep * (Math.PI / 180));
    }
    return { unit: "m", value };
  }
  if (law.type === "section-side") {
    const area: IModelMeasure = read(law.area);
    if (area.unit !== "m2" || area.value <= 0)
      throw new RangeError("A section needs a positive area in square metres");
    // The section covers this share of the rectangle about it.
    const box: number = area.value /
      (law.section === "ellipse" ? Math.PI / 4 : 1 / 2);
    if (law.other !== undefined) {
      const other: IModelMeasure = read(law.other);
      if (other.unit !== "m" || other.value <= 0)
        throw new RangeError("A section needs a positive side in metres");
      return { unit: "m", value: box / other.value };
    }
    const across: IModelMeasure = read(law.across);
    const along: IModelMeasure = read(law.along);
    if (across.unit !== along.unit || Math.min(across.value, along.value) <= 0)
      throw new RangeError("A section needs commensurate positive weights");
    const share: number = law.axis === "across"
      ? across.value / along.value
      : along.value / across.value;
    return { unit: "m", value: Math.sqrt(box * share) };
  }
  if (law.type === "swing-clearance") {
    const width: number = run(law.width);
    const thickness: number = run(law.thickness);
    const angle: IModelMeasure = read(law.angle);
    if (
      width === 0 ||
      angle.unit !== "degrees" ||
      angle.value < 0 ||
      angle.value > 180
    )
      throw new RangeError("A leaf needs a positive width and a turn from 0 to 180 degrees");
    const turn: number = angle.value * (Math.PI / 180);
    // From the hinge, the leaf's far corner reaches width * cos and its back
    // edge adds thickness * sin. The passage is what lies past both.
    const reach: number = Math.max(0, width * Math.cos(turn)) +
      thickness * Math.sin(turn);
    return { unit: "m", value: Math.max(0, width - reach) };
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

  function run(name: string): number {
    const length: IModelMeasure = read(name);
    if (length.unit !== "m" || length.value < 0)
      throw new RangeError(`${name} must be a length in metres, not negative`);
    return length.value;
  }
}
