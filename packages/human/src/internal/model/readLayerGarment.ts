import type {
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieDressing,
  IAutoMovieGarmentDeclaration,
} from "@automovie/interface";

import { readHumanScope } from "./readHumanScope";

/** Resolve a layer's reference at its lexical owner, preserving missing reads. */
export function readLayerGarment(
  context: IAutoMovieCompilerQueryContext,
  layer: IAutoMovieCompilerQueryContext.IData<IAutoMovieDressing.ILayer>,
  owners: readonly IAutoMovieCompilerOwner[],
): IAutoMovieCompilerQueryContext.IData<IAutoMovieGarmentDeclaration> | undefined {
  const ref: typeof layer.garment = layer.garment;
  if (ref.type === "garment") return ref;
  const member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieGarmentDeclaration> | undefined =
    readHumanScope(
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
    passages: member.field("passages")?.value,
    holds: member.field("holds")?.value,
    sites: member.field("sites")?.value,
    solids: member.field("solids")?.value,
    limits: member.field("limits")?.value,
    fabric: member.field("fabric")?.value,
    spacing: member.field("spacing")?.value,
  };
}
