import type {
  IAutoMovieConstructionRealization,
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import type { IConstructionVertex } from "./IConstructionVertex";
import type { IConstructionVertexTrace } from "./IConstructionVertexTrace";

/**
 * Read detached evidence in request order. Membership comes from final
 * connectivity, independently of the owner's existence or position.
 * A duplicate chart name cannot select a unique evaluator.
 */
export function readConstructionVertices(
  realized: IAutoMovieConstructionRealization.IRealization | IAutoMovieConstructionRealization.IWithoutSkin,
  trace: IConstructionVertexTrace,
  indices: readonly number[],
): IAutoMovieResult<IConstructionVertex, IAutoMovieGeometryError, null>[] {
  const { mesh } = realized;
  if (mesh === null)
    return indices.map((raw: number, index: number) => refuseGeometry("mesh", "No emitted mesh", {
      path: `$input.vertices[${index}]`, value: raw,
    }));
  const corners: Map<number, number[]> = new Map();
  for (const raw of indices)
    if (
      Number.isSafeInteger(raw) &&
      raw >= 0 &&
      raw < mesh.positions.length / 3
    )
      corners.set(raw, []);
  // Sparse selections often occupy a single short rail. Avoid hashing
  // the rest of a high-detail mesh, without assuming any vertex ordering.
  if (corners.size !== 0) {
    let first: number = Infinity;
    let last: number = -Infinity;
    for (const raw of corners.keys()) {
      first = Math.min(first, raw);
      last = Math.max(last, raw);
    }
    for (let offset: number = 0; offset < mesh.indices.length; ++offset) {
      const raw: number = mesh.indices[offset]!;
      if (raw >= first && raw <= last) corners.get(raw)?.push(offset);
    }
  }
  return indices.map((
    raw: number,
    index: number,
  ): IAutoMovieResult<IConstructionVertex, IAutoMovieGeometryError, null> => {
    const offsets: number[] | undefined = corners.get(raw);
    if (offsets === undefined)
      return refuseGeometry("mesh", "No such emitted row", {
        path: `$input.vertices[${index}]`, value: raw,
      });
    const row: IAutoMovieConstructionRealization.IVertex | null = trace.read!(raw);
    if (!row)
      return refuseGeometry("mesh", "Missing or ambiguous emitted owner", {
        path: `$input.vertices[${index}]`, value: raw,
      });
    return {
      success: true,
      value: {
        ...row, authority: trace.authorities[row.owner]!,
        boundary: trace.boundary.get(raw) ?? null,
        corners: offsets.slice(),
      },
    };
  });
}
