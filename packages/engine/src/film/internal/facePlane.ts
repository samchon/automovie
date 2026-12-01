import type { IAutoMovieHeightSurface } from "@automovie/interface";
import { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { EDGE_ON_TOLERANCE } from "./EDGE_ON_TOLERANCE";

/*
 * The plane a transform carries its local XZ plane onto, spelled as the height
 * rule surfaceHeightAt reads, or `null` when that image stands edge-on
 * to the ground.
 *
 * The face is spanned by the images of local `+X` and `+Z`, so its normal is
 * their cross product and it passes through the transform's own origin. A
 * normal with no vertical component of its own is the vertical face, and a
 * transform that collapses the face to a line or a point answers with the zero
 * normal, which the same comparison catches: in both, the height over `(x, z)`
 * is not a function, so there is no rule to read it by. The test is taken
 * against the normal's own length rather than against a length in metres, so a
 * face states its tilt the same way at whatever size it was staged.
 */
export function facePlane(matrix: number[]): IAutoMovieHeightSurface | null {
  const normal: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    { x: matrix[0]!, y: matrix[1]!, z: matrix[2]! },
    { x: matrix[8]!, y: matrix[9]!, z: matrix[10]! },
  );
  if (Math.abs(normal.y) <= EDGE_ON_TOLERANCE * AutoMovieEngineVector3.length(normal))
    return null;
  const slopeX: number = -normal.x / normal.y;
  const slopeZ: number = -normal.z / normal.y;
  return {
    height: {
      kind: "plane",
      originHeight: matrix[13]! - slopeX * matrix[12]! - slopeZ * matrix[14]!,
      slopeX,
      slopeZ,
    },
  };
}
