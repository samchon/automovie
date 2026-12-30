import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieCurveBoundaryEdge64,
  IAutoMovieCurveHierarchyFrame64,
} from "@automovie/interface";

import { AutoMovieGeometryMatrix4 } from "../../math/algebra/AutoMovieGeometryMatrix4";

/**
 * Index a hierarchy's frames, world matrices and boundary edges.
 *
 * Returns the context revision. Throws when a parent does not precede its
 * unique bone or a frame is not a proper rotation.
 */
export function prepareCurveParentContext(
  localFrames: readonly IAutoMovieCurveHierarchyFrame64[],
  edges: readonly IAutoMovieCurveBoundaryEdge64[],
  frames: Map<string, IAutoMovieCurveHierarchyFrame64>,
  matrices: Map<string, number[]> | undefined,
  connections: Map<string, IAutoMovieCurveBoundaryEdge64>,
): string {
  for (const frame of localFrames) {
    const parent: IAutoMovieCurveHierarchyFrame64 | undefined =
      frame.parent === null ? undefined : frames.get(frame.parent);
    if (
      !frame.bone ||
      frames.has(frame.bone) ||
      (frame.parent !== null && parent === undefined)
    )
      throw new Error("Parents must precede unique bones");
    const r: AutoMovieMatrix3Tuple.ReadonlyRows = frame.rotation;
    // Each unordered pair has the same products in the same order.
    for (let i: number = 0; i < 3; i++)
      for (let j: number = i; j < 3; j++) {
        const a = r[i]!;
        const b = r[j]!;
        const dot = a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
        if (Math.abs(dot - (i === j ? 1 : 0)) <= 64 * Number.EPSILON) continue;
        throw new Error("Proper orthonormal frame required");
      }
    const determinant: number =
      r[0][0] * (r[1][1] * r[2][2] - r[1][2] * r[2][1]) -
      r[0][1] * (r[1][0] * r[2][2] - r[1][2] * r[2][0]) +
      r[0][2] * (r[1][0] * r[2][1] - r[1][1] * r[2][0]);
    if (determinant <= 0)
      throw new Error("Reflected frames are not proper rotations");
    let rotation: AutoMovieMatrix3Tuple.ReadonlyRows;
    let translation: Readonly<AutoMovieVector3Tuple>;
    if (matrices !== undefined) {
      const local: number[] = [
        r[0][0],
        r[1][0],
        r[2][0],
        0,
        r[0][1],
        r[1][1],
        r[2][1],
        0,
        r[0][2],
        r[1][2],
        r[2][2],
        0,
        ...frame.translationMm,
        1,
      ];
      const world: number[] =
        parent === undefined
          ? local
          : AutoMovieGeometryMatrix4.multiply(
              matrices.get(parent.bone)!,
              local,
            );
      if (world.some((value: number): boolean => !Number.isFinite(value)))
        throw new Error("Resolved curve frame must remain finite");
      rotation = [
        [world[0]!, world[4]!, world[8]!],
        [world[1]!, world[5]!, world[9]!],
        [world[2]!, world[6]!, world[10]!],
      ];
      translation = [world[12]!, world[13]!, world[14]!];
      matrices.set(frame.bone, world);
    } else if (parent === undefined) {
      const t = frame.translationMm;
      rotation = [
        [r[0][0], r[0][1], r[0][2]],
        [r[1][0], r[1][1], r[1][2]],
        [r[2][0], r[2][1], r[2][2]],
      ];
      translation = [t[0], t[1], t[2]];
      if (
        !Number.isFinite(translation[0]) ||
        !Number.isFinite(translation[1]) ||
        !Number.isFinite(translation[2])
      )
        throw new Error("Resolved curve frame must remain finite");
    } else {
      const pr = parent.rotation;
      const pt = parent.translationMm;
      const lt = frame.translationMm;
      const r00: number = pr[0][0] * r[0][0] + pr[0][1] * r[1][0] + pr[0][2] * r[2][0];
      const r01: number = pr[0][0] * r[0][1] + pr[0][1] * r[1][1] + pr[0][2] * r[2][1];
      const r02: number = pr[0][0] * r[0][2] + pr[0][1] * r[1][2] + pr[0][2] * r[2][2];
      const r10: number = pr[1][0] * r[0][0] + pr[1][1] * r[1][0] + pr[1][2] * r[2][0];
      const r11: number = pr[1][0] * r[0][1] + pr[1][1] * r[1][1] + pr[1][2] * r[2][1];
      const r12: number = pr[1][0] * r[0][2] + pr[1][1] * r[1][2] + pr[1][2] * r[2][2];
      const r20: number = pr[2][0] * r[0][0] + pr[2][1] * r[1][0] + pr[2][2] * r[2][0];
      const r21: number = pr[2][0] * r[0][1] + pr[2][1] * r[1][1] + pr[2][2] * r[2][1];
      const r22: number = pr[2][0] * r[0][2] + pr[2][1] * r[1][2] + pr[2][2] * r[2][2];
      const tx: number = pr[0][0] * lt[0] + pr[0][1] * lt[1] + pr[0][2] * lt[2] + pt[0];
      const ty: number = pr[1][0] * lt[0] + pr[1][1] * lt[1] + pr[1][2] * lt[2] + pt[1];
      const tz: number = pr[2][0] * lt[0] + pr[2][1] * lt[1] + pr[2][2] * lt[2] + pt[2];
      if (
        !Number.isFinite(r00) || !Number.isFinite(r01) || !Number.isFinite(r02) ||
        !Number.isFinite(r10) || !Number.isFinite(r11) || !Number.isFinite(r12) ||
        !Number.isFinite(r20) || !Number.isFinite(r21) || !Number.isFinite(r22) ||
        !Number.isFinite(tx) || !Number.isFinite(ty) || !Number.isFinite(tz)
      )
        throw new Error("Resolved curve frame must remain finite");
      rotation = [
        [r00, r01, r02],
        [r10, r11, r12],
        [r20, r21, r22],
      ];
      translation = [tx, ty, tz];
    }
    frames.set(frame.bone, {
      bone: frame.bone,
      parent: frame.parent,
      rotation,
      translationMm: translation,
    });
  }
  for (const edge of edges) {
    if (
      connections.has(edge.id) ||
      !frames.has(edge.ownerBone) ||
      !frames.has(edge.consumerBone)
    )
      throw new Error("Unique edges need actual owner and consumer bones");
    connections.set(edge.id, Object.freeze(structuredClone(edge)));
  }
  return JSON.stringify({
    frames: [...frames.values()],
    edges: [...connections.values()],
  });
}
