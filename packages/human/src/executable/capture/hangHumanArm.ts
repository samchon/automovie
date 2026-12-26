import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanBodyMeasures } from "@automovie/interface";

/**
 * How far from the plumb line the arms of a standing person hang, in degrees.
 *
 * An arm turns about its shoulder until its inner side lies on the waist or the hip, so a heavy
 * person's arms hang farther out than a slender one's. Each level asks for the angle at which
 * the arm just clears it, and the greater one stands. At the chest the arm still grows out of
 * the trunk, so that level asks for nothing.
 *
 * Derived: the bone stands half the breadth of the trunk and the radius of the arm beside the
 * middle, as far down as the level lies under the shoulder joint.
 *
 * @param measures Resolved measures of the body, mm.
 * @param shoulder Height of the shoulder joint and its way from the middle, mm.
 */
export function hangHumanArm(
  measures: Pick<IAutoMovieHumanBodyMeasures, "waistBreadth" | "waistHeight" | "hipBreadth" | "buttockHeight"
    | "acromialHeight" | "upperArmLength" | "forearmLength" | "upperArmCircumference" | "elbowCircumference" | "wristCircumference">,
  shoulder: { readonly height: number; readonly aside: number },
): number {
  const { acromialHeight, upperArmLength, forearmLength }: typeof measures = measures;
  /** Girth of the arm by the way down from the shoulder point. */
  const girths: readonly (readonly [way: number, girth: number])[] = [
    [upperArmLength / 2, measures.upperArmCircumference],
    [upperArmLength, measures.elbowCircumference],
    [upperArmLength + forearmLength, measures.wristCircumference],
  ];
  const levels: readonly (readonly [breadth: number, height: number])[] =
    [[measures.waistBreadth, measures.waistHeight], [measures.hipBreadth, measures.buttockHeight]];
  return Math.max(0, ...levels.map(([breadth, height]) => {
    const out: number = breadth / 2 + girthAt(girths, acromialHeight - height) / (2 * Math.PI) - shoulder.aside;
    return AutoMovieGeometryMath.atan2(out, shoulder.height - height) * 180 / Math.PI;
  }));
}

/** The girth between two known ones, and the outermost one beyond them. */
function girthAt(girths: readonly (readonly [way: number, girth: number])[], way: number): number {
  const next: number = girths.findIndex(([at]) => at >= way);
  if (next <= 0) return girths.at(next)![1];
  const [from, first]: readonly [number, number] = girths[next - 1]!;
  const [to, second]: readonly [number, number] = girths[next]!;
  return first + (second - first) * (way - from) / (to - from);
}
