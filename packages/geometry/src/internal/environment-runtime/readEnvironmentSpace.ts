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
import { prepareRepeatSelection } from "./prepareRepeatSelection";
import { publishPartModel } from "./publishPartModel";

/** Ask the owning session for the space once, without implying a staging replacement. */
export function readEnvironmentSpace(
  request: IAutoMovieCompilerRequest,
  selection: IAutoMovieCompilerSelection<"environment">,
  space: IAutoMoviePartSpace,
  resolve: readEnvironmentSpace.Resolve | undefined,
  readLayout: (layout: IAutoMovieEnvironmentDeclaration, site: IAutoMovieCompilerRequest.ISite) => IAutoMovieResult<
    IEnvironmentInput, readEnvironmentSpace.Finding, IEnvironmentInput | null
  >,
  errors: readEnvironmentSpace.Finding[],
  warnings: readEnvironmentSpace.Finding[],
  links?: readonly IAutoMovieEnvironmentSpaceLink[],
  repeats = prepareRepeatSelection(space),
): Pick<
  IEnvironmentInput,
  "parts" | "riding" | "layouts" | "ways" | "spaceLinks" | "spaceStationAnchors" | "spaceStations"
> {
  const parts: IEnvironmentInput.IPart[] = [];
  const layouts: IEnvironmentInput.ILayout[] = [];
  if (!resolve) {
    const result = request.run<never, "unsupported">({ selection }, () => ({
      success: false, value: null,
      errors: [familyFinding("environment.space", "unsupported", ["space"], space.id,
        "No part space resolver is installed.", "Install the part space queries in this session.")],
    }));
    if (!result.success) for (const finding of result.errors) errors.push(finding);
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
  const iterations = preparePlacementIterations(space, repeats);
  const published = new Map<IAutoMovieGeometryPartCompiled, IEnvironmentInput.IModel>();
  for (const { path, worldFrame, compiled, activeStatic } of placed.value.occurrences)
    if (activeStatic) add(path, worldFrame, compiled);
  for (const opening of placed.value.openings)
    if (!opening.replaced) add(opening.path, opening.modelWorldFrame, opening.compiled, opening);
  // A move changes the world composition, not the selection or bindings
  // of the entries in this child. Keep it out of the tracked source.
  for (const { path, layout: { frame, ...layout } } of placed.value.layouts) {
    const sourcePath: (string | number)[] = ["space"];
    const ordinals = iterations(path, sourcePath);
    sourcePath.push("layout");
    const result = readLayout(layout, {
      selection, sourcePath, segments: ["space", ...path, "layout"], iterations: ordinals,
    });
    if (!result.success) for (const finding of result.errors) {
      // The inline layout is admitted again under its occurrence id. Keep the
      // original admission, including the locations of both declarations.
      if (finding.producer === "compiler") {
        const authored = [...sourcePath, ...finding.segments];
        if (errors.some((outer) => outer.producer === finding.producer && outer.kind === finding.kind &&
          outer.reason === finding.reason && Object.is(outer.value, finding.value) &&
          outer.segments.length >= authored.length &&
          authored.every((part, i) => outer.segments[outer.segments.length - authored.length + i] === part)))
          continue;
      }
      errors.push(finding);
    }
    if (result.warnings) for (const warning of result.warnings) warnings.push(warning);
    if (result.value) {
      // Only the part-space resolver uses this encoding. Retain the full
      // selection id for binding, diagnostics and occurrence-specific reuse.
      let definitionId: string | undefined;
      if (layout.id.startsWith("[") && layout.id === result.value.source.id) {
        try {
          const parts: unknown = JSON.parse(layout.id);
          if (Array.isArray(parts) && parts.length === path.length + 1 &&
              path.every((part, i) => part === parts[i]) && typeof parts[path.length] === "string")
            definitionId = parts[path.length];
        } catch (error) {
          if (!(error instanceof SyntaxError)) throw error;
        }
      }
      layouts.push({ path, frame, sourcePath, iterations: ordinals, input: result.value,
        ...(definitionId !== undefined && { definitionId }) });
    }
  }
  const anchors = linkAnchors(space, placed.value, links, repeats);
  const rides = placed.value.ridingPlaces;
  const carriers = rides?.length
    ? new Map(placed.value.occurrences.map((part) => [JSON.stringify(part.path), part]))
    : undefined;
  const riding = rides?.flatMap(({ path, parentPath, part, port, restOffset }) => {
    const carrier = carriers?.get(JSON.stringify(part));
    if (!carrier) return [];
    const frame = port !== null && Object.hasOwn(carrier.compiled.ports, port)
      ? carrier.compiled.ports[port]?.restFrame : undefined;
    return [{
      path, parentPath, part, port, restOffset,
      carrier: { position: carrier.worldFrame.translation, rotation: carrier.worldFrame.rotation },
      portFrame: frame ? { position: frame.translation, rotation: frame.rotation } : null,
    }];
  });
  return {
    parts,
    ...(riding?.length && { riding }),
    layouts,
    ...(placed.value.ways && { ways: placed.value.ways }),
    ...(placed.value.links?.length && { spaceLinks: placed.value.links }),
    ...(anchors?.length && { spaceStationAnchors: anchors }),
    ...(placed.value.deferredStations?.length && {
      spaceStations: placed.value.deferredStations,
    }),
  };

  function add(
    path: readonly string[], frame: IAutoMovieTransform, compiled: IAutoMovieGeometryPartCompiled,
    installation?: IAutoMovieGeometryPartSpaceCompiled.IOpening,
  ): void {
    let model = published.get(compiled);
    if (!model) {
      model = publishPartModel(request.model, compiled);
      published.set(compiled, model);
    }
    parts.push({ path: [path[0]!, ...path.slice(1)], model, opening: !!installation, iterations: iterations(path),
      ...(installation && {
        installation,
        openingJoints: installation.controls.flatMap((control) => control.kind === "joint" ? [control.target] : []),
      }),
      frame: { position: frame.translation, rotation: frame.rotation } });
  }
}

/** Publish a requested endpoint under its public name, even when two ports share a frame. */
function linkAnchors(
  space: IAutoMoviePartSpace,
  compiled: IAutoMovieGeometryPartSpaceCompiled,
  links: readonly IAutoMovieEnvironmentSpaceLink[] | undefined,
  repeats: ReturnType<typeof prepareRepeatSelection>,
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
        if (repeats.ordinal(child.repeat, prefix, prefix.length - 1, member) === undefined) return;
        prefix.push(member);
        const overrides = child.repeat.byKey;
        if (overrides && Object.hasOwn(overrides, member)) owner = overrides[member]?.space ?? owner;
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
