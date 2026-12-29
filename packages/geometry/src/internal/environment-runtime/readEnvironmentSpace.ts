import type {
  AutoMovieEnvironmentFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieModelReader,
  IAutoMoviePartSpace,
  IAutoMovieResult,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import type { IAutoMovieGeometryPartSpaceCompiled } from "../../model/IAutoMovieGeometryPartSpaceCompiled";
import { familyFinding } from "../family/familyFinding";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { publishPartModel } from "./publishPartModel";

/** Ask the owning session for the space once, without implying a staging replacement. */
export function readEnvironmentSpace(
  request: IAutoMovieCompilerRequest,
  selection: IAutoMovieCompilerSelection<"environment">,
  space: IAutoMoviePartSpace,
  resolve: readEnvironmentSpace.Resolve | undefined,
  readLayout: (layout: IAutoMovieEnvironmentDeclaration) => IAutoMovieResult<
    IEnvironmentInput, readEnvironmentSpace.Finding, IEnvironmentInput | null
  >,
  errors: readEnvironmentSpace.Finding[],
  warnings: readEnvironmentSpace.Finding[],
): Pick<
  IEnvironmentInput,
  "parts" | "layouts" | "ways" | "spaceLinks" | "spaceStationAnchors" | "spaceStations"
> {
  const parts: IEnvironmentInput.IPart[] = [];
  const layouts: IEnvironmentInput.ILayout[] = [];
  if (!resolve) {
    const result = request.run<never, "unsupported">({ selection }, () => ({
      success: false, value: null,
      errors: [familyFinding("environment.space", "unsupported", ["space"], space.id,
        "No part space resolver is installed.", "Install the part space queries in this session.")],
    }));
    if (!result.success) errors.push(...result.errors);
    return {};
  }
  // A site prefix is outside the selected declaration. Walk into its space
  // instead, so the reporter sees the locations on each nested placement.
  type Relative = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;
  const inside = (finding: Relative): Relative => ({
    ...finding, via: [{ segments: ["space"] }, ...(finding.via ?? [])],
  });
  const placed = request.run({ selection }, (context) => {
    const result = resolve(context, { space, replaced: [] });
    if (result.success && !result.warnings) return result;
    const heard = result.warnings && { warnings: result.warnings.map(inside) };
    return result.success
      ? { ...result, ...heard }
      : { ...result, errors: result.errors.map(inside), ...heard };
  });
  if (!placed.success) for (const cause of placed.errors)
    errors.push({ ...cause, kind: "dependency", causes: [cause] });
  for (const cause of placed.warnings ?? [])
    warnings.push({ ...cause, kind: "dependency", causes: [cause] });
  if (!placed.value) return {};
  const published = new Map<IAutoMovieGeometryPartCompiled, IEnvironmentInput.IModel>();
  for (const { path, worldFrame, compiled, activeStatic } of placed.value.occurrences)
    if (activeStatic) add(path, worldFrame, compiled, false);
  for (const { path, modelWorldFrame, compiled, replaced } of placed.value.openings)
    if (!replaced) add(path, modelWorldFrame, compiled, true);
  // A move changes the world composition, not the selection or bindings
  // of the entries in this child. Keep it out of the tracked source.
  for (const { path, layout: { frame, ...layout } } of placed.value.layouts) {
    const result = readLayout(layout);
    if (!result.success) errors.push(...result.errors);
    if (result.warnings) warnings.push(...result.warnings);
    if (result.value) layouts.push({ path, frame, input: result.value });
  }
  return {
    parts,
    layouts,
    ...(placed.value.ways && { ways: placed.value.ways }),
    ...(placed.value.links?.length && { spaceLinks: placed.value.links }),
    ...(placed.value.stationAnchors?.length && {
      spaceStationAnchors: placed.value.stationAnchors,
    }),
    ...(placed.value.deferredStations?.length && {
      spaceStations: placed.value.deferredStations,
    }),
  };

  function add(
    path: readonly string[], frame: IAutoMovieTransform, compiled: IAutoMovieGeometryPartCompiled, opening: boolean,
  ): void {
    let model = published.get(compiled);
    if (!model) {
      model = publishPartModel(request.model, compiled);
      published.set(compiled, model);
    }
    parts.push({ path: [path[0]!, ...path.slice(1)], model, opening,
      frame: { position: frame.translation, rotation: frame.rotation } });
  }
}

export namespace readEnvironmentSpace {
  export type Finding = IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">;
  export type Resolve = (
    context: IAutoMovieCompilerQueryContext,
    key: { readonly space: IAutoMoviePartSpace; readonly replaced: readonly (readonly string[])[] },
  ) => IAutoMovieResult<
    IAutoMovieGeometryPartSpaceCompiled,
    IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
    IAutoMovieGeometryPartSpaceCompiled | null
  >;
}
