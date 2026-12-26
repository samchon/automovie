import type { IAutoMovieModel } from "@automovie/interface";

import type { IArchetypeCaptureMember } from "./IArchetypeCaptureMember";
import { sameCaptureGeometry } from "./sameCaptureGeometry";

/**
 * Keep every rigid binding in its rest frame. A drawn line has a new
 * surface between its posed ends, even when the part id stays the same.
 * Only lines published without physical matter may replace that surface.
 */
export function prepareCaptureLines(
  { scene, publication, pose }: IArchetypeCaptureMember,
): IAutoMovieModel {
  if (!pose) return scene;
  const drawn = new Set(publication?.model.spans.filter((span) => span.matter === null)
    .map((span) => span.id));
  const parts = drawn.size === 0 ? scene.parts : scene.parts.map((part, i) => {
    const next = pose.parts[i];
    return !next || next.id !== part.id || !drawn.has(part.id)
      ? part
      : { ...part, geometry: next.geometry };
  });
  if (!sameCaptureGeometry(parts, pose.parts))
    throw new Error("Placed capture requires fixed geometry across articulation");
  return parts === scene.parts ? scene : { ...scene, parts };
}
