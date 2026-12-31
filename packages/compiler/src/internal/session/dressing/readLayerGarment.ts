import type {
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieDressing,
  IAutoMovieGarmentDeclaration,
} from "@automovie/interface";

import { readDressingScope } from "./readDressingScope";

/**
 * Resolve the garment before requesting the sections used by this layer.
 * Read shared supports and passages only when the layer inherits them.
 */
export function readLayerGarment(
  context: IAutoMovieCompilerQueryContext,
  layer: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing.ILayer>,
  owners: readonly IAutoMovieCompilerOwner[],
): IAutoMovieCompilerQueryContext.IData<IAutoMovieGarmentDeclaration> | undefined {
  const { garment: ref, holds, passages } = layer;
  if (ref.type === "garment") {
    if (holds === undefined && passages === undefined) return ref;
    return {
      ...ref,
      ...(holds !== undefined && { holds }),
      ...(passages !== undefined && { passages }),
    };
  }
  const member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieGarmentDeclaration> | undefined =
    readDressingScope(
      [...owners, { type: "layer", id: layer.id }],
      ref.scope,
      (scope: readonly IAutoMovieCompilerOwner[]) =>
        context.member("garment", ref.id, scope),
    );
  if (!member) return undefined;
  return {
    type: "garment",
    id: member.id,
    name: member.field("name")!.value,
    groups: member.field("groups")?.value,
    pieces: member.field("pieces")!.value,
    seams: member.field("seams")!.value,
    density: member.field("density")!.value,
    figures: member.field("figures")?.value,
    unknowns: member.field("unknowns")?.value,
    solve: member.field("solve")?.value,
    overlays: member.field("overlays")?.value,
    folds: member.field("folds")?.value,
    closures: member.field("closures")?.value,
    finishes: member.field("finishes")?.value,
    passages: passages ?? member.field("passages")?.value,
    holds: holds ?? member.field("holds")?.value,
    sites: member.field("sites")?.value,
    solids: member.field("solids")?.value,
    limits: member.field("limits")?.value,
    fabric: member.field("fabric")?.value,
    spacing: member.field("spacing")?.value,
  };
}
