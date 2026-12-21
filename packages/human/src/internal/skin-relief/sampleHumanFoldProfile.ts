/**
 * Signed rim-furrow fold cross-section kernel pairing a narrow central valley
 * with subtle flanking raised rims.
 *
 * Ported from `skin_fold` in
 * `SamG-Coder/HumanGenProc@63a1591eea999e4c18aa57abc78348ad09da1212`
 * (`crates/body-render/src/colour.wgsl:20-23`, MIT License, Copyright (c) 2026
 * SamG-Coder and contributors):
 * `exp2(-d^2) - 0.33 * exp2(-(d - 1.65)^2)`.
 *
 * @param distance Non-negative normalized distance from the crease centreline.
 * @returns Signed kernel amplitude (positive in the furrow centre, negative on
 *   the flanking rim).
 */
export function sampleHumanFoldProfile(distance: number): number {
  const d: number = Math.abs(distance);
  const rim: number = d - 1.65;
  return Math.exp(-d * d * Math.LN2) - 0.33 * Math.exp(-rim * rim * Math.LN2);
}
