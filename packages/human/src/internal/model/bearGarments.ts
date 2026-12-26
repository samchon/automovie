import { AutoMovieGeometryMeshReduction } from "@automovie/geometry";
import type { IAutoMovieModelProducts } from "@automovie/interface";

import { garmentWearerRows } from "../garment-wearer/garmentWearerRows";

/** The part of the skin that bears cloth: the fewest of its vertices that keep its shape within the deviation. */
export function bearGarments(
  wearer: IAutoMovieModelProducts["wearer"],
  deviation: number,
): Pick<IAutoMovieModelProducts["wearer"], "positions" | "indices" | "joints" | "rings"> {
  const { positions, indices, joints, rings } = wearer;
  // Resolve seams before reduction so the edge fans survive compaction.
  const shared: Uint32Array | undefined = garmentWearerRows(wearer);
  const { vertices, indices: faces } = AutoMovieGeometryMeshReduction.reduce(
    positions,
    shared ? Uint32Array.from(indices, (row) => shared[row]!) : indices,
    deviation,
  );
  return {
    positions: vertices.flatMap((v) => [
      positions[3 * v]!,
      positions[3 * v + 1]!,
      positions[3 * v + 2]!,
    ]),
    indices: faces,
    joints,
    ...(rings && { rings }),
  };
}
