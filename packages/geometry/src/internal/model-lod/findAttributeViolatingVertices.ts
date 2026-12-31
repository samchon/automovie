import type { IAutoMovieMesh } from "@automovie/interface";

import type { AutoMovieGeometryMeshReduction } from "../../geometry/mesh/AutoMovieGeometryMeshReduction";
import { AutoMovieGeometryTolerance } from "../../math/algebra/AutoMovieGeometryTolerance";
import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import type { IAttributeSurface } from "./IAttributeSurface";
import { certifySurfaceAttributes } from "./certifySurfaceAttributes";

/**
 * Linear colour, just under half of the smallest step that an 8-bit sRGB channel
 * shows. That step is 1 / (255 * 12.92), at the dark end of the curve.
 */
const COLOR_LIMIT: number = 1.5e-4;
/** Image turns, less than half a texel of a 4096-texel image. It absorbs rounding. */
const UV_LIMIT: number = 1e-4;
/** Share of the relief, one fiftieth of the 0.5% that a size may miss. */
const RELIEF_LIMIT: number = 1e-4;

/**
 * Verify that a reduced mesh keeps the attributes of its source (colors, normals,
 * UVs, moreUvs, reliefWeights) over the whole surface.
 *
 * A coordinate set that an image is read by may move that image by less than half a
 * texel. A set that no image reads shows nothing, so only its removed vertices are
 * compared, with a wider allowance.
 *
 * @param source The triangles of `mesh`, prepared once for all its candidates.
 * @returns The vertices whose loss breaks a limit, and the greatest turn of a normal in
 *   degrees where all limits hold. Vertices between which a limit breaks are listed too,
 *   and can be vertices that the reduced mesh still has.
 */
export function findAttributeViolatingVertices(
  mesh: IAutoMovieMesh,
  source: IAttributeSurface,
  reducedVertices: readonly number[],
  reducedIndices: readonly number[],
  geoNormalAngleDegrees: number = 0,
  localError: number = 0,
  imageTurns: ReadonlyMap<number, number> = new Map(),
): AutoMovieGeometryMeshReduction.IAttributeCertificate {
  const { positions, normals, colors, reliefWeights } = mesh;
  const vertexCount: number = Math.floor(positions.length / 3);
  const attributes: AutoMovieGeometryMeshReduction.IAttribute[] = [];
  if (colors !== undefined && colors.length >= 3 * vertexCount)
    attributes.push({
      source: colors, size: Math.round(colors.length / vertexCount), limit: COLOR_LIMIT,
    });
  if (reliefWeights !== undefined && reliefWeights.length >= vertexCount)
    attributes.push({
      source: reliefWeights, size: Math.round(reliefWeights.length / vertexCount), limit: RELIEF_LIMIT,
    });
  const unread: ArrayLike<number>[] = [];
  for (const [set, stream] of [mesh.uvs, ...(mesh.moreUvs ?? [])].entries()) {
    if (stream === null || stream.length < 2 * vertexCount) continue;
    const turns: number = imageTurns.get(set) ?? 0;
    // Turning keeps the length of a slide and scaling multiplies it by at most the image turns.
    if (turns > 0) attributes.push({ source: stream, size: 2, limit: UV_LIMIT / turns, together: true });
    else unread.push(stream);
  }

  return certifySurfaceAttributes({
    positions,
    source,
    reduced: { vertices: reducedVertices, indices: reducedIndices },
    request: {
      distance: localError,
      attributes,
      ...(normals !== null && normals.length >= 3 * vertexCount && {
        normals: {
          source: normals,
          // A normal may turn with the certified surface and by the general rotation limit beyond it.
          maxDegrees: geoNormalAngleDegrees + AutoMovieGeometryTolerance.POLICY.maxRotationDegrees,
        },
      }),
    },
    holds: unread.length === 0 ? undefined : (vertex, corners, { weights, distance }): boolean =>
      unread.every((stream: ArrayLike<number>): boolean => {
        const allowed: number = textureAllowance(
          positions, stream, corners, distance, geoNormalAngleDegrees, localError,
        );
        return [0, 1].every((k: number): boolean => Math.abs(
          stream[2 * vertex + k]! -
          weights[0] * stream[2 * corners[0] + k]! -
          weights[1] * stream[2 * corners[1] + k]! -
          weights[2] * stream[2 * corners[2] + k]!,
        ) <= allowed);
      }),
  });
}

/**
 * How much a coordinate that no image reads may differ on a reduced triangle.
 *
 * A flat surface allows rounding alone. Elsewhere the greatest change of the coordinate along
 * an edge is multiplied by a movement: the distance to the vertex, the error budget and the
 * sag of the longest edge under the certified bend. An image would slide farther than the
 * error budget under it where the coordinates narrow to a pole, so it never serves a set
 * that an image reads.
 */
function textureAllowance(
  pos: ArrayLike<number>,
  uvs: ArrayLike<number>,
  corners: readonly [number, number, number],
  distance: number,
  geoNormalAngleDegrees: number,
  localError: number,
): number {
  if (distance <= 1e-12 && geoNormalAngleDegrees <= 1e-9) return UV_LIMIT;
  let stretch: number = 0;
  let longest: number = 0;
  for (let i: number = 0; i < 3; ++i) {
    const p: number = corners[i]!;
    const q: number = corners[(i + 1) % 3]!;
    const length: number = hypotBinary64(
      pos[3 * q]! - pos[3 * p]!,
      pos[3 * q + 1]! - pos[3 * p + 1]!,
      pos[3 * q + 2]! - pos[3 * p + 2]!,
    );
    longest = Math.max(longest, length);
    if (length <= 1e-12) continue;
    const change: number = hypotBinary64(
      uvs[2 * q]! - uvs[2 * p]!,
      uvs[2 * q + 1]! - uvs[2 * p + 1]!,
    );
    stretch = Math.max(stretch, change / length);
  }
  const bend: number = cosBinary64(Math.min(90, geoNormalAngleDegrees) * DEG2RAD);
  return Math.max(UV_LIMIT, stretch * (distance + localError + longest * (1 - bend)));
}
