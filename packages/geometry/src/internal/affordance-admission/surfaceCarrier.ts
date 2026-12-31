import type {
  IAutoMovieModelPart,
  IAutoMovieModelPlace,
} from "@automovie/interface";

/**
 * Find the rigid, undeformed model part that carries an articulated surface:
 * its `materialPart`, or else the articulation's sole driven part.
 */
export function surfaceCarrier(
  surface: IAutoMovieModelPlace,
  affordances: readonly IAutoMovieModelPlace[] | null | undefined,
  parts: readonly IAutoMovieModelPart[] | undefined,
): IAutoMovieModelPart | undefined {
  if (surface.rides === undefined || !affordances || !parts) return undefined;
  let joint: IAutoMovieModelPlace | undefined;
  for (let i: number = 0; i < affordances.length; ++i) {
    const candidate: IAutoMovieModelPlace = affordances[i]!;
    if (candidate.id !== surface.rides) continue;
    if (joint !== undefined) return undefined;
    joint = candidate;
  }
  if (joint === undefined || joint.kind === undefined) return undefined;
  const mounted: readonly string[] = joint.parts ?? [];
  const chosen: string | undefined =
    surface.materialPart ?? (mounted.length === 1 ? mounted[0] : undefined);
  if (chosen === undefined || !mounted.includes(chosen)) return undefined;
  let part: IAutoMovieModelPart | undefined;
  for (let i: number = 0; i < parts.length; ++i) {
    const candidate: IAutoMovieModelPart = parts[i]!;
    if (candidate.id !== chosen) continue;
    if (part !== undefined) return undefined;
    part = candidate;
  }
  if (
    part === undefined ||
    part.attachedBone !== null ||
    (part.geometry.type === "mesh" &&
      (part.geometry.mesh.skin !== null ||
        (part.geometry.mesh.targets?.length ?? 0) !== 0))
  )
    return undefined;
  return part;
}
