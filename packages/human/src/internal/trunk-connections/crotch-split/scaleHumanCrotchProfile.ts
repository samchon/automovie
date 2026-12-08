import type { IHumanCrotchProfile } from "./IHumanCrotchProfile";

/**
 * Scale a reference midsagittal perineal crotch arch profile under hip-skin
 * depth and breadth caliper scale ratios.
 *
 * Mathematical and anatomical basis:
 * - Longitudinal seam coordinates `alongM` lie along the anteroposterior
 *   midsagittal chord and therefore scale linearly with `hipDepthRatio`
 *   (`Derived`).
 * - Arch vertical recess `depthM` scales with the isotropic cross-sectional
 *   geometric mean `sqrt(hipDepthRatio * hipBreadthRatio)`, preserving arch
 *   aspect relative to total pelvic cross-sectional scale (`ESTIMATE`).
 * - At unit baseline `(1, 1)` the reference profile is returned untouched.
 *
 * Provisional limitation: coupling vertical arch recess solely to the geometric
 * mean of hip depth and breadth ratios is a provisional tissue prior
 * (`ESTIMATE`); pelvic skeletal depth and perineal soft-tissue thickness vary
 * independently across people.
 *
 * @param profile Reference perineal arch profile.
 * @param hipDepthRatio Positive anteroposterior hip-skin scale ratio.
 * @param hipBreadthRatio Positive mediolateral hip-skin scale ratio.
 * @returns Scaled perineal arch profile.
 */
export function scaleHumanCrotchProfile(
  profile: IHumanCrotchProfile,
  hipDepthRatio: number,
  hipBreadthRatio: number,
): IHumanCrotchProfile {
  if (hipDepthRatio <= 0 || hipBreadthRatio <= 0)
    throw new Error(
      "crotch profile scaling requires positive hip caliper ratios",
    );
  if (profile.corner <= 0)
    throw new Error("crotch profile corner span must be positive");
  let prevAlong: number = 0;
  for (const knot of profile.knots) {
    if (knot.alongM <= prevAlong)
      throw new Error(
        "crotch profile knot alongM values must be strictly increasing and positive",
      );
    if (knot.depthM < 0)
      throw new Error("crotch profile knot depthM values must be non-negative");
    prevAlong = knot.alongM;
  }
  if (hipDepthRatio === 1 && hipBreadthRatio === 1) return profile;
  const depthScale: number = Math.sqrt(hipDepthRatio * hipBreadthRatio);
  return {
    ...profile,
    knots: profile.knots.map(
      ({
        alongM,
        depthM,
      }: IHumanCrotchProfile["knots"][number]): IHumanCrotchProfile["knots"][number] => ({
        alongM: alongM * hipDepthRatio,
        depthM: depthM * depthScale,
      }),
    ),
  };
}
