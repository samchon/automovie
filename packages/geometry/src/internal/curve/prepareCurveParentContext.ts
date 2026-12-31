import type {
  AutoMovieMatrix3Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieCurveBoundaryEdge64,
  IAutoMovieCurveHierarchyFrame64,
} from "@automovie/interface";

import { carryCurvePoint } from "./carryCurvePoint";

/**
 * Index a hierarchy's world frames and boundary edges.
 *
 * Throws when a parent does not precede its unique bone, a frame is not a
 * proper rotation, a resolved translation leaves binary64 or an edge is
 * repeated or names an unknown bone.
 */
export function prepareCurveParentContext(
  localFrames: readonly IAutoMovieCurveHierarchyFrame64[],
  edges: readonly IAutoMovieCurveBoundaryEdge64[],
  frames: Map<string, IAutoMovieCurveHierarchyFrame64>,
  connections: Map<string, IAutoMovieCurveBoundaryEdge64>,
): void {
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
        if (Math.abs(dot - (i === j ? 1 : 0)) > 64 * Number.EPSILON)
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
    if (parent === undefined) {
      const t = frame.translationMm;
      rotation = [
        [r[0][0], r[0][1], r[0][2]],
        [r[1][0], r[1][1], r[1][2]],
        [r[2][0], r[2][1], r[2][2]],
      ];
      translation = [t[0], t[1], t[2]];
    } else {
      const pr = parent.rotation;
      rotation = [
        [
          pr[0][0] * r[0][0] + pr[0][1] * r[1][0] + pr[0][2] * r[2][0],
          pr[0][0] * r[0][1] + pr[0][1] * r[1][1] + pr[0][2] * r[2][1],
          pr[0][0] * r[0][2] + pr[0][1] * r[1][2] + pr[0][2] * r[2][2],
        ],
        [
          pr[1][0] * r[0][0] + pr[1][1] * r[1][0] + pr[1][2] * r[2][0],
          pr[1][0] * r[0][1] + pr[1][1] * r[1][1] + pr[1][2] * r[2][1],
          pr[1][0] * r[0][2] + pr[1][1] * r[1][2] + pr[1][2] * r[2][2],
        ],
        [
          pr[2][0] * r[0][0] + pr[2][1] * r[1][0] + pr[2][2] * r[2][0],
          pr[2][0] * r[0][1] + pr[2][1] * r[1][1] + pr[2][2] * r[2][1],
          pr[2][0] * r[0][2] + pr[2][1] * r[1][2] + pr[2][2] * r[2][2],
        ],
      ];
      translation = carryCurvePoint(
        pr,
        parent.translationMm,
        frame.translationMm,
        "Resolved curve frame must remain finite",
      );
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
}
