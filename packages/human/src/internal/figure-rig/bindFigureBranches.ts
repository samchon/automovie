import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanSkinPiece } from "../skin-rig/IHumanSkinPiece";

/**
 * Project carrier-local triangles into the drawing's rest frame in metres.
 *
 * Each link owns a rigid section of the assembly, including both rails of
 * its membrane. All vertices of that section have unit weight on that link.
 * The child origin is shared by the ends of the two adjoining segments.
 */
export function bindFigureBranches(
  placed: readonly IPlaced[],
): IHumanSkinPiece[] {
  const pieces: IHumanSkinPiece[] = [];
  for (const { bone, frame, surfaces } of placed) {
    const point: ReturnType<typeof AutoMovieGeometryRigidTransform.preparePoint> = AutoMovieGeometryRigidTransform.preparePoint(frame);
    for (const { id, positions: raw, indices } of surfaces) {
      const positions: number[] = new Array<number>(raw.length);
      for (let i = 0; i < raw.length; i += 3) {
        const p: IAutoMovieVector3 = point({
          x: raw[i]!,
          y: raw[i + 1]!,
          z: raw[i + 2]!,
        });
        positions[i] = p.x;
        positions[i + 1] = p.y;
        positions[i + 2] = p.z;
      }
      pieces.push({
        joint: bone,
        name: id,
        material: "human.skin",
        positions,
        indices: Array.from(indices),
      });
    }
  }
  return pieces;
}

interface ISurface {
  readonly id: string;
  readonly positions: ArrayLike<number>;
  readonly indices: ArrayLike<number>;
}

interface IPlaced {
  readonly bone: string;
  readonly frame: IAutoMovieRigidTransform;
  readonly surfaces: readonly ISurface[];
}
