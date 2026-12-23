import type { IMorphLimits } from "./IMorphLimits";

/**
 * Limits of a desktop device under WebGL 2. The weights of 256 targets fill 64
 * of the 256 uniform vectors that WebGL 2 promises a vertex shader.
 *
 * @todo A production declares no render machine, and the renderer passes no
 * device. Once either gives its limits, they are passed in place of this value.
 */
export const DEFAULT_MORPH_LIMITS: IMorphLimits = { textureSize: 16384, targets: 256 };
