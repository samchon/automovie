import type {
  AutoMovieHumanoidBone,
  IAutoMovieGarmentWearer,
  IAutoMovieHumanUnderwear,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGarmentCoverageSpecification } from "./IGarmentCoverageSpecification";

/**
 * Specify the chest and pelvis that simple opaque adult sports underwear
 * must cover before a wearer is shown, from the wearer's rest joints.
 *
 * Heights run along +Y from the midpoint of the hip joints. The pelvis and
 * chest use their own horizontal hip and shoulder spans. The chest midline
 * rises from the hip midpoint to the shoulder joint midpoint. All bounds are
 * conventions, independent of any pattern's design lines and not anatomical
 * estimates; certification holds only for these regions:
 *
 * - Chest: from 62% to 80% of the hip-to-shoulder height, all round the torso
 *   within three quarters of the shoulder half-span of the midline.
 * - Pelvis: from hip joint height to 10% of the hip-to-shoulder height above
 *   it, all round, joined by a medial strip within a quarter of the hip
 *   half-span of the midline that continues down to 20% of the hip-to-knee
 *   height below the hip joints, through the crotch.
 *
 * Insets are metres to the nearest bound, so a pose carries the regions by
 * vertex. Vertices the wearer rejects lie outside both, a hip-to-shoulder
 * height deep. Each requirement names the chosen garment, so an omitted one is
 * a missing panel. The standoff admits layers from 0.5 mm, which keeps an
 * opaque layer separable from skin at delivery depth precision, to 5 mm, the
 * farthest a fitted stretch layer may stand.
 *
 * @throws For a missing or nonfinite joint, collapsed proportions or a
 *   nonfinite rest position.
 */
export function prepareUnderwearCoverage(
  wearer: IAutoMovieGarmentWearer,
  choices: IAutoMovieHumanUnderwear,
): IGarmentCoverageSpecification {
  const { positions, joints, accepts }: IAutoMovieGarmentWearer = wearer;
  function joint(name: AutoMovieHumanoidBone): IAutoMovieVector3 {
    const value: IAutoMovieVector3 | undefined = joints[name];
    if (!value || ![value.x, value.y, value.z].every(Number.isFinite))
      throw new Error("Missing or invalid coverage joint " + name);
    return value;
  }
  const left: IAutoMovieVector3 = joint("leftUpperLeg");
  const right: IAutoMovieVector3 = joint("rightUpperLeg");
  const shoulderLeft: IAutoMovieVector3 = joint("leftUpperArm");
  const shoulderRight: IAutoMovieVector3 = joint("rightUpperArm");
  const kneeLeft: IAutoMovieVector3 = joint("leftLowerLeg");
  const kneeRight: IAutoMovieVector3 = joint("rightLowerLeg");
  const hx: number = (left.x + right.x) / 2;
  const hy: number = (left.y + right.y) / 2;
  const hz: number = (left.z + right.z) / 2;
  const span: number = Math.hypot(right.x - left.x, right.z - left.z);
  const sx: number = (right.x - left.x) / span;
  const sz: number = (right.z - left.z) / span;
  const torso: number = (shoulderLeft.y + shoulderRight.y) / 2 - hy;
  const mx: number = (shoulderLeft.x + shoulderRight.x) / 2 - hx;
  const mz: number = (shoulderLeft.z + shoulderRight.z) / 2 - hz;
  const shoulders: number =
    Math.hypot(shoulderRight.x - shoulderLeft.x, shoulderRight.z - shoulderLeft.z) /
      2;
  const tx: number = (shoulderRight.x - shoulderLeft.x) / (2 * shoulders);
  const tz: number = (shoulderRight.z - shoulderLeft.z) / (2 * shoulders);
  const leg: number = hy - (kneeLeft.y + kneeRight.y) / 2;
  if (
    ![span, torso, shoulders, leg].every((x: number): boolean => Number.isFinite(x) && x > 0)
  )
    throw new Error("Invalid coverage proportions.");
  if (positions.length % 3 !== 0)
    throw new Error("Wearer positions need three coordinates each.");
  const count: number = positions.length / 3;
  const chest: Float64Array = new Float64Array(count);
  const pelvis: Float64Array = new Float64Array(count);
  const waist: number = 0.1 * torso;
  const strip: number = 0.125 * span;
  const crotch: number = 0.2 * leg;
  for (let v: number = 0; v < count; ++v) {
    const x: number = positions[3 * v]!;
    const y: number = positions[3 * v + 1]!;
    const z: number = positions[3 * v + 2]!;
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(z))
      throw new Error("Nonfinite wearer position.");
    if (accepts && !accepts(v)) {
      chest[v] = -torso;
      pelvis[v] = -torso;
      continue;
    }
    const height: number = y - hy;
    const across: number = Math.abs((x - hx) * sx + (z - hz) * sz);
    pelvis[v] = Math.max(
      Math.min(height, waist - height),
      Math.min(strip - across, height + crotch, waist - height),
    );
    const rise: number = height / torso;
    const side: number = Math.abs(
      (x - hx - rise * mx) * tx + (z - hz - rise * mz) * tz,
    );
    chest[v] =
      Math.min(height - 0.62 * torso, 0.8 * torso - height, 0.75 * shoulders - side);
  }
  return {
    requirements: [
      {
        name: "chest",
        panels: choices.top === "none" ? [] : [choices.top],
        inside: chest,
      },
      {
        name: "pelvis",
        panels: choices.bottom === "none" ? [] : [choices.bottom],
        inside: pelvis,
      },
    ],
    standoff: { minimum: 0.0005, maximum: 0.005 },
  };
}
