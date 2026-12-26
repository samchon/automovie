import type { IPatchMesh } from "./IPatchMesh";
import { patchTriangleNormal } from "./patchTriangleNormal";
import { atan2Binary64, hypotBinary64 } from "../binary64/binary64Operations";

/**
 * Gauss curvature gathered at each free vertex: the angle its triangles leave
 * missing from a full turn (Meyer et al., 2003, section 4). Rim vertices have
 * none.
 */
export function readPatchTurn({
  positions,
  triangles,
  fixed,
}: IPatchMesh): Float64Array {
  const missing: Float64Array = new Float64Array(positions.length / 3).fill(
    2 * Math.PI,
  );
  for (let i: number = 0; i < triangles.length; ++i) {
    const t: number = i - (i % 3);
    const [o, a, b]: number[] = [
      triangles[i]!,
      triangles[t + ((i + 1) % 3)]!,
      triangles[t + ((i + 2) % 3)]!,
    ];
    let dot: number = 0;
    for (let d: number = 0; d < 3; ++d)
      dot +=
        (positions[3 * a! + d]! - positions[3 * o! + d]!) *
        (positions[3 * b! + d]! - positions[3 * o! + d]!);
    const normal = patchTriangleNormal(positions, o!, a!, b!);
    missing[o!]! -= atan2Binary64(
      hypotBinary64(normal[0], normal[1], normal[2]),
      dot,
    );
  }
  return missing.fill(0, 0, fixed);
}
