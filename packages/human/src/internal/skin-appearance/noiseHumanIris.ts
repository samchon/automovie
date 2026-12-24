import { hashHumanIris } from "./hashHumanIris";

/**
 * Smooth value noise in `[0, 1]` over cells of one unit.
 *
 * @reference UMA at ec4f46de402122ff0f99d7c590dcf7082ccda016 (MIT),
 *   OverlayPainter/Plugins/EyeIrisGeneratorPlugin.cs,
 *   `EyeIrisMaterial.Noise`, ported; https://github.com/umasteeringgroup/UMA
 */
export function noiseHumanIris(px: number, py: number, seed: number): number {
  const x: number = Math.floor(px);
  const y: number = Math.floor(py);
  const a: number = (px - x) * (px - x) * (3 - 2 * (px - x));
  const b: number = (py - y) * (py - y) * (3 - 2 * (py - y));
  return mix(
    mix(hashHumanIris(x, y, seed), hashHumanIris(x + 1, y, seed), a),
    mix(hashHumanIris(x, y + 1, seed), hashHumanIris(x + 1, y + 1, seed), a),
    b,
  );
}

function mix(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
