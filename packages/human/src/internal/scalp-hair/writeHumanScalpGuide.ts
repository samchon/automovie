import type { IHumanScalpSample } from "../hair-surface/IHumanScalpSample";

/**
 * Derived orthonormal frame. With surface normal N and crown tangent T,
 * U follows N × T, V follows rN − sT and U × V points along sN + rT.
 * Store root, full width, full growth vector and unit shading normal in
 * twelve doubles. The source may reuse its sample storage on every call.
 */
export function writeHumanScalpGuide(
  frames: Float64Array,
  offset: number,
  sample: IHumanScalpSample,
  width: number,
  length: number,
  radial: number,
  outward: number,
): void {
  const { position, normal: n, tangent: t }: IHumanScalpSample = sample;
  // Allow a float32 rounding unit per component of the input frame and
  // both factors of each product in the three-term inner products.
  const tolerance: number = 6 / (1 << 23);
  if (
    !position.every(Number.isFinite) ||
    !(Math.abs(Math.hypot(...n) - 1) <= tolerance) ||
    !(Math.abs(Math.hypot(...t) - 1) <= tolerance) ||
    !(Math.abs(n[0] * t[0] + n[1] * t[1] + n[2] * t[2]) <= tolerance)
  )
    throw new RangeError("Invalid scalp contact frame.");
  frames.set(position, offset);
  frames[offset + 3] = width * (n[1] * t[2] - n[2] * t[1]);
  frames[offset + 4] = width * (n[2] * t[0] - n[0] * t[2]);
  frames[offset + 5] = width * (n[0] * t[1] - n[1] * t[0]);
  for (let k: number = 0; k < 3; ++k) {
    frames[offset + 6 + k] = length * (radial * n[k] - outward * t[k]);
    frames[offset + 9 + k] = outward * n[k] + radial * t[k];
  }
}
