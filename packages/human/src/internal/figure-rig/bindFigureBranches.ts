import { AutoMovieGeometryRigidTransform as R } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanSkinPiece } from "../skin-rig/IHumanSkinPiece";
import type { extendFigureRig } from "./extendFigureRig";

/**
 * Place each separate piece in the rest frame of its drawing.
 *
 * Each link owns a rigid section of the assembly, including both rails of
 * its membrane. All vertices of that section have unit weight on that link.
 * The child origin is shared by the ends of the two adjoining segments.
 */
export function bindFigureBranches(
  { rig, surfaces }: ReturnType<typeof extendFigureRig>,
  anchors: ReadonlyMap<string, IAutoMovieRigidTransform>,
): IHumanSkinPiece[] {
  const frames: Map<string, IAutoMovieRigidTransform> = new Map(anchors);
  const pieces: IHumanSkinPiece[] = [];
  for (const { child, parent, frame } of rig.joints ?? []) {
    const shapes = surfaces.get(child);
    if (!shapes) continue;
    const placed: IAutoMovieRigidTransform = frames.get(child) ?? R.prepareCompose(frames.get(parent)!)(frame);
    frames.set(child, placed);
    const point: ReturnType<typeof R.preparePoint> = R.preparePoint(placed);
    for (const shape of shapes) {
      const positions: number[] = [];
      const raw: Float64Array = shape.positions;
      for (let i = 0; i < raw.length; i += 3) {
        const p: IAutoMovieVector3 = point({ x: raw[i]!, y: raw[i + 1]!, z: raw[i + 2]! });
        positions.push(p.x, p.y, p.z);
      }
      pieces.push({
        joint: child, name: shape.id, material: "human.skin",
        positions, indices: Array.from(shape.indices),
      });
    }
  }
  return pieces;
}
