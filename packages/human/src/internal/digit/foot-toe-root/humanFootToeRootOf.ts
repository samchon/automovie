import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootToeBreadth,
  IAutoMovieHumanFootToeRoot,
} from "@automovie/interface";

import { humanSeamUnionWidth } from "../../seam/seam-union/humanSeamUnionWidth";

/**
 * The first section's length along a toe's line, mm.
 *
 * @param breadth The toe's line and breadth.
 * @param clefts The toe's clefts, left frame.
 * @param depth The toe's half depth at a length along its line, mm.
 * @param cap The toe's cap length.
 */
export function humanFootToeRootOf(
  breadth: IAutoMovieHumanFootToeBreadth.IBreadth,
  clefts: readonly AutoMovieVector3Tuple[],
  depth: IAutoMovieHumanFootToeRoot.OfDepth,
  cap: number,
): number {
  const parting: number = Math.max(
    ...clefts.map((c: AutoMovieVector3Tuple): number =>
      AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(c, breadth.head), breadth.tangent),
    ),
  );
  // Reserve a blend on each side of the first section. If the web reaches
  // the cap, bound its run by the local fillet, never a fixed length in mm.
  const blend: number = humanSeamUnionWidth(
    depth(parting),
    breadth.half(parting),
  );
  if (!Number.isFinite(cap) || cap <= 0 || !Number.isFinite(parting + blend))
    throw new Error("Toe root requires a finite cleft and positive cap");
  return Math.min(parting + blend, cap - Math.min(blend, cap / 2));
}
