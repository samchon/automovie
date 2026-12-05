import type { AutoMovieMatrix3Tuple, AutoMovieVector3Tuple, IAutoMovieCurveBoundaryEdge64, IAutoMovieCurveHierarchyFrame64 } from "@automovie/interface";
import { AutoMovieEngineMatrix4 } from "../../math/AutoMovieEngineMatrix4";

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
  matrices: Map<string, number[]>,
  connections: Map<string, IAutoMovieCurveBoundaryEdge64>,
): string {
  for (const frame of localFrames) {
    if (
      !frame.bone ||
      frames.has(frame.bone) ||
      (frame.parent !== null && !frames.has(frame.parent))
    )
      throw new Error("Parents must precede unique bones");
    for (let i: number = 0; i < 3; i++)
      for (let j: number = 0; j < 3; j++) {
        const dot: number = frame.rotation[i]!.reduce(
          (s: number, x: number, k: number): number =>
            s + x * frame.rotation[j]![k]!,
          0,
        );
        if (Math.abs(dot - (i === j ? 1 : 0)) > 64 * Number.EPSILON)
          throw new Error("Proper orthonormal frame required");
      }
    const r: AutoMovieMatrix3Tuple.ReadonlyRows = frame.rotation;
    const determinant: number =
      r[0][0] * (r[1][1] * r[2][2] - r[1][2] * r[2][1]) -
      r[0][1] * (r[1][0] * r[2][2] - r[1][2] * r[2][0]) +
      r[0][2] * (r[1][0] * r[2][1] - r[1][1] * r[2][0]);
    if (determinant <= 0)
      throw new Error("Reflected frames are not proper rotations");
    const parent: IAutoMovieCurveHierarchyFrame64 | undefined =
      frame.parent === null ? undefined : frames.get(frame.parent);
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
        : AutoMovieEngineMatrix4.multiply(
            matrices.get(parent.bone)!,
            local,
          );
    // Detects overflow of this code's own frame composition, not an invalid
    // input.
    if (world.some((value: number): boolean => Math.abs(value) === Infinity))
      throw new Error("Resolved curve frame must remain finite");
    function row(i: number): Readonly<AutoMovieVector3Tuple> {
      return [world[i]!, world[4 + i]!, world[8 + i]!];
    }
    const rotation: AutoMovieMatrix3Tuple.ReadonlyRows = [
      row(0),
      row(1),
      row(2),
    ];
    const translation: Readonly<AutoMovieVector3Tuple> = [
      world[12]!,
      world[13]!,
      world[14]!,
    ];
    frames.set(frame.bone, {
      bone: frame.bone,
      parent: frame.parent,
      rotation,
      translationMm: translation,
    });
    matrices.set(frame.bone, world);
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
