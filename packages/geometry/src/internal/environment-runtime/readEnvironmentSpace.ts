import type {
  AutoMovieEnvironmentFindingKind,
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentSpaceLink,
  IAutoMovieModelReader,
  IAutoMoviePartSpace,
  IAutoMovieResult,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import type { IAutoMovieGeometryPartSpaceCompiled } from "../../model/IAutoMovieGeometryPartSpaceCompiled";
import { familyFinding } from "../family/familyFinding";
import { compose } from "../rigid-transforms/transform/compose";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import { preparePlacementIterations } from "./preparePlacementIterations";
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
  links?: readonly IAutoMovieEnvironmentSpaceLink[],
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
    errors.push(cause.kind === "range"
      ? { ...cause, kind: "range" }
      : { ...cause, kind: "dependency", causes: [cause] });
  for (const cause of placed.warnings ?? [])
    warnings.push({ ...cause, kind: "dependency", causes: [cause] });
  if (!placed.value) return {};
  const iterations = preparePlacementIterations(space);
  const published = new Map<IAutoMovieGeometryPartCompiled, IEnvironmentInput.IModel>();
  for (const { path, worldFrame, compiled, activeStatic } of placed.value.occurrences)
    if (activeStatic) add(path, worldFrame, compiled, false);
  for (const { path, modelWorldFrame, compiled, replaced, controls } of placed.value.openings)
    if (!replaced) add(path, modelWorldFrame, compiled, true,
      controls.flatMap((control) => control.kind === "joint" ? [control.target] : []));
  // A move changes the world composition, not the selection or bindings
  // of the entries in this child. Keep it out of the tracked source.
  for (const { path, layout: { frame, ...layout } } of placed.value.layouts) {
    const result = readLayout(layout);
    if (!result.success) errors.push(...result.errors);
    if (result.warnings) warnings.push(...result.warnings);
    if (result.value) layouts.push({ path, frame, iterations: iterations(path), input: result.value });
  }
  const anchors = linkAnchors(space, placed.value, links);
  return {
    parts,
    layouts,
    ...(placed.value.ways && { ways: placed.value.ways }),
    ...(placed.value.links?.length && { spaceLinks: placed.value.links }),
    ...(anchors?.length && { spaceStationAnchors: anchors }),
    ...(placed.value.deferredStations?.length && {
      spaceStations: placed.value.deferredStations,
    }),
  };

  function add(
    path: readonly string[], frame: IAutoMovieTransform, compiled: IAutoMovieGeometryPartCompiled, opening: boolean,
    openingJoints?: readonly string[],
  ): void {
    let model = published.get(compiled);
    if (!model) {
      model = publishPartModel(request.model, compiled);
      published.set(compiled, model);
    }
    parts.push({ path: [path[0]!, ...path.slice(1)], model, opening, iterations: iterations(path),
      ...(openingJoints && { openingJoints }),
      frame: { position: frame.translation, rotation: frame.rotation } });
  }
}

/** Publish a requested endpoint under its public name, even when two ports share a frame. */
function linkAnchors(
  space: IAutoMoviePartSpace,
  compiled: IAutoMovieGeometryPartSpaceCompiled,
  links: readonly IAutoMovieEnvironmentSpaceLink[] | undefined,
): readonly IAutoMovieEnvironmentAnchor[] | undefined {
  if (!compiled.links?.length && !links?.length) return compiled.stationAnchors;
  type Occurrence = IAutoMovieGeometryPartSpaceCompiled.IOccurrence;
  type Path = IAutoMovieEnvironmentSpaceLink["from"];
  const parts = new Map<string, Occurrence>();
  for (const part of compiled.occurrences)
    if (part.activeStatic) parts.set(JSON.stringify(part.path), part);
  const children = new Map<IAutoMoviePartSpace, Map<string, IAutoMoviePartSpace.IChild>>();
  const anchors: IAutoMovieEnvironmentAnchor[] = [...(compiled.stationAnchors ?? [])];
  const visited = new Set<string>(anchors.map(({ path }) => JSON.stringify(path)));
  for (const group of [links, compiled.links]) {
    for (const link of group ?? []) {
      publish(link.from);
      publish(link.to);
    }
  }
  return anchors;

  function publish(path: Path): void {
    const key: string = JSON.stringify(path);
    if (visited.has(key)) return;
    visited.add(key);
    let owner: IAutoMoviePartSpace = space;
    const prefix: string[] = [];
    const ancestry = new Set<IAutoMoviePartSpace>();
    let tail: readonly string[] = path;
    while (tail.length) {
      // The compiler keeps the sound occurrences of a cyclic declaration.
      if (ancestry.has(owner)) return;
      ancestry.add(owner);
      if (tail.length === 1 && owner.ports && Object.hasOwn(owner.ports, tail[0]!))
        tail = owner.ports[tail[0]!]!.anchor;
      let byName = children.get(owner);
      if (!byName) {
        byName = new Map();
        for (const child of owner.children ?? [])
          if (!byName.has(child.name)) byName.set(child.name, child);
        children.set(owner, byName);
      }
      const child = byName.get(tail[0]!);
      if (!child) break;
      prefix.push(child.name);
      owner = child.space;
      if (child.repeat) {
        const member = tail[1];
        if (member === undefined) return;
        prefix.push(member);
        const overrides = child.repeat.byKey;
        if (overrides && Object.hasOwn(overrides, member)) owner = overrides[member]!.space ?? owner;
        tail = tail.slice(2);
      } else tail = tail.slice(1);
    }
    if (!tail.length) return;
    const origin = parts.get(JSON.stringify([...prefix, ...tail]));
    if (origin) {
      if (key !== JSON.stringify(origin.path)) {
        const { translation, rotation } = origin.worldFrame;
        anchors.push({ path, frame: { position: translation, rotation } });
      }
      return;
    }
    const name = tail[tail.length - 1]!;
    const part = parts.get(JSON.stringify([...prefix, ...tail.slice(0, -1)]));
    if (!part) return;
    const { ports, sites } = part.compiled;
    const port = Object.hasOwn(ports, name) ? ports[name]
      : Object.hasOwn(sites, name) ? sites[name] : undefined;
    if (!port) return;
    // The placement already publishes sites under their own names.
    if (Object.hasOwn(sites, name) && key === JSON.stringify([...part.path, name])) return;
    const frame = compose(part.worldFrame, port.restFrame);
    anchors.push({ path, frame: { position: frame.translation, rotation: frame.rotation } });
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
