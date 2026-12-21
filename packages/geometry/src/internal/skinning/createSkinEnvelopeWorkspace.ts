import type { ISkinEnvelopeWorkspace } from "./ISkinEnvelopeWorkspace";

/** Allocate a reusable caller-owned workspace for `computePoseEnvelope`. */
export function createSkinEnvelopeWorkspace(
  initialJoints: number = 0,
): ISkinEnvelopeWorkspace {
  const n: number = Math.max(0, initialJoints);
  return {
    rotations: new Uint32Array(n),
    imageX: new Float64Array(n),
    imageY: new Float64Array(n),
    imageZ: new Float64Array(n),
    reaches: new Float64Array(n),
  };
}
