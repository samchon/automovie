import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";
import type { IAutoMovieHumanOralAnatomy } from "@automovie/interface";

import { HUMAN_MOUTH_PRIOR_MUCOSA } from "../head/mouth-prior/HUMAN_MOUTH_PRIOR_MUCOSA";

/**
 * Limit the inner lip's retreat against the upper dental arch.
 *
 * VocalTractLab places the lips in front of the gum ridge. Human measures the person's
 * envelope at both lateral coordinates. A motion can compress a layer by at most its own
 * free depth. The smooth limit and anatomical support are geometric estimates.
 *
 * @param mouth The person's registered anatomy in millimetres.
 * @param positions Rest points of the prepared surface in metres.
 * @returns Forward relief in metres for a vertex and its proposed position
 *   in metres, after the jaw slide and free lining transfer.
 */
export function prepareHumanLipCompression(
  mouth: IAutoMovieHumanOralAnatomy,
  positions: ArrayLike<number>,
): (vertex: number, x: number, y: number, z: number) => number {
  const margin: number = HUMAN_MOUTH_PRIOR_MUCOSA / 1000;
  const start: number = mouth.edge[1] / 1000 - margin;
  const vestibuleX: number = mouth.vestibule.x;
  const vestibuleSweep: number = mouth.vestibule.sweep;
  const vestibuleWidthMm: number = mouth.vestibule.width;
  const width: number = vestibuleWidthMm / 1000;
  const ceiling: number = (mouth.vestibule.y + mouth.vestibule.up) / 1000;
  const vertexCount: number = positions.length / 3;
  const depthReady: Uint8Array = new Uint8Array(vertexCount);
  const depths: Float64Array = new Float64Array(vertexCount);
  function envelope(z: number): number {
    const q: number = Math.min(1, Math.abs(1000 * z) / vestibuleWidthMm);
    return (vestibuleX - vestibuleSweep * q * q) / 1000 - margin;
  }
  return (vertex: number, x: number, y: number, z: number): number => {
    if (y <= start || y >= ceiling || Math.abs(z) >= width) return 0;
    let gap: number;
    if (depthReady[vertex] === 0) {
      gap = positions[3 * vertex]! - envelope(positions[3 * vertex + 2]!);
      depths[vertex] = gap;
      depthReady[vertex] = 1;
    } else {
      gap = depths[vertex]!;
    }
    if (gap <= 0) return 0;
    const retreat: number = gap - (x - envelope(z));
    if (retreat <= 0) return 0;
    const weight: number =
      AutoMovieGeometryUnitStepOperations.smootherstepClamped((y - start) / margin) *
      AutoMovieGeometryUnitStepOperations.smootherstepClamped((ceiling - y) / margin) *
      AutoMovieGeometryUnitStepOperations.smootherstepClamped((width - Math.abs(z)) / margin);
    return weight *
      retreat *
      (1 -
      gap / AutoMovieGeometryMath.hypot(gap, retreat));
  };
}
