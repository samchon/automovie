import type {
  IAutoMovieAffordance,
  IAutoMovieModelPart,
} from "@automovie/interface";

import { ARTICULATION_KINDS } from "./ARTICULATION_KINDS";

/**
 * Find the rigid, undeformed model part that carries an articulated surface:
 * its `materialPart`, or else the articulation's sole driven part.
 */
export function surfaceCarrier(
  surface: IAutoMovieAffordance,
  affordances: readonly IAutoMovieAffordance[] | null | undefined,
  parts: readonly IAutoMovieModelPart[] | undefined,
): IAutoMovieModelPart | undefined {
  if (surface.kind !== "surface" || surface.rides === undefined)
    return undefined;
  const joints: IAutoMovieAffordance[] = (affordances ?? []).filter(
    (candidate: IAutoMovieAffordance): boolean => candidate.id === surface.rides,
  );
  const joint: IAutoMovieAffordance | undefined = joints[0];
  if (
    joints.length !== 1 ||
    joint === undefined ||
    !ARTICULATION_KINDS.includes(joint.kind)
  )
    return undefined;
  const mounted: readonly string[] = joint.parts ?? [];
  const chosen: string | undefined =
    surface.materialPart ?? (mounted.length === 1 ? mounted[0] : undefined);
  if (chosen === undefined || !mounted.includes(chosen)) return undefined;
  const matches: IAutoMovieModelPart[] = (parts ?? []).filter(
    (part: IAutoMovieModelPart): boolean => part.id === chosen,
  );
  const part: IAutoMovieModelPart | undefined = matches[0];
  if (
    matches.length !== 1 ||
    part === undefined ||
    part.attachedBone !== null ||
    (part.geometry.type === "mesh" &&
      (part.geometry.mesh.skin !== null ||
        (part.geometry.mesh.targets?.length ?? 0) !== 0))
  )
    return undefined;
  return part;
}
