import { AutoMovieGeometryLoftTopology } from "@automovie/geometry";
import type { IAutoMovieHumanLoftMesh } from "@automovie/interface";

/**
 * Connect two cyclic rings of one chain that carry different phase sets.
 *
 * Both rings follow the same chain correspondence, so their vertices can
 * be merged by phase: walking both rings in increasing phase, each step
 * advances the ring whose next vertex has the smaller phase and emits one
 * triangle. The result is the zipper band used where a child chain leaves
 * the vertices it inherited from its parent for its own phase set, so
 * vertex density follows each chain's size rather than its ancestry.
 *
 * Phases are reduced modulo 2pi; each ring must be monotone in phase
 * along its vertex order, as both correspondence rules produce.
 *
 * @param context Buffers to grow.
 * @param lower Lower ring vertices.
 * @param lowerPhases Phase of each lower vertex in radians.
 * @param upper Upper ring vertices.
 * @param upperPhases Phase of each upper vertex in radians.
 */
export function humanLoftMeshZipper(
  context: IAutoMovieHumanLoftMesh.IContext,
  lower: readonly number[],
  lowerPhases: readonly number[],
  upper: readonly number[],
  upperPhases: readonly number[],
): void {
  AutoMovieGeometryLoftTopology.zipper(
    context.indices,
    lower,
    lowerPhases,
    upper,
    upperPhases,
  );
}
