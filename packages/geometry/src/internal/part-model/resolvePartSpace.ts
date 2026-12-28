import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelPart,
  IAutoMovieModelReader,
  IAutoMoviePartOpening,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
  IAutoMovieResult,
  IAutoMovieTransform,
  IAutoMovieVector2,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import type { IAutoMovieGeometryPartSpaceCompiled } from "../../model/IAutoMovieGeometryPartSpaceCompiled";
import type { IAutoMovieGeometryPartSpaceInput } from "../../model/IAutoMovieGeometryPartSpaceInput";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { invertFrame } from "../model-runtime/invertFrame";
import { modelResult } from "../model-runtime/modelResult";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { planarRegionFailure } from "../planar-region/planarRegionFailure";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { of } from "../rigid-transforms/transform/of";
import type { ILaidPartSpace } from "./ILaidPartSpace";
import { assemblePartModel } from "./assemblePartModel";
import { layPartSpace } from "./layPartSpace";
import { partFrameToTransform } from "./partFrameToTransform";
import { resolvePartWays } from "./resolvePartWays";
import { scopePartAssembly } from "./scopePartAssembly";
import { scopePartResult } from "./scopePartResult";
import { transformToPartFrame } from "./transformToPartFrame";
import { unstatedPartLook } from "./unstatedPartLook";

/**
 * Resolve a space with the spaces in it: place its parts, install what fills the openings
 * of its walls and leave out of the static parts what a staged body replaces.
 *
 * The layout of each declared space is laid out once and placed for every copy of it. A
 * statement that cannot be resolved is left out with its finding, and the rest stands.
 */
export function resolvePartSpace(
  input: IAutoMovieGeometryPartSpaceInput,
): IAutoMovieResult<
  IAutoMovieGeometryPartSpaceCompiled,
  IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding>,
  IAutoMovieGeometryPartSpaceCompiled | null
> {
  return modelResult("model.space", (issues) => resolve(input, issues));
}

type Path = readonly (string | number)[];
type Ring = readonly (readonly [number, number])[];
type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;

/** What every copy of one declared space shares, in the frame of that space. */
interface IOwn {
  readonly cuts: ReadonlyMap<number, readonly IAutoMovieVector2[]>;
  readonly laid: ILaidPartSpace | null;
  readonly faults: readonly ILaidPartSpace.IFault[];
}

function resolve(
  input: IAutoMovieGeometryPartSpaceInput,
  issues: ModelIssues,
): IAutoMovieGeometryPartSpaceCompiled {
  const asked: ReadonlySet<string> = new Set(
    (input.replacedPaths ?? []).map((path) => JSON.stringify(path)),
  );
  const replacedPaths: (readonly string[])[] = [];
  const occurrences: IAutoMovieGeometryPartSpaceCompiled.IOccurrence[] = [];
  const openings: IAutoMovieGeometryPartSpaceCompiled.IOpening[] = [];
  const openingsByPath: Record<string, IAutoMovieGeometryPartSpaceCompiled.IOpening> = {};
  const layouts: IAutoMovieGeometryPartSpaceCompiled.ILayout[] = [];
  const staticParts: IAutoMovieModelPart[] = [];
  const occupied = new Set<string>();
  const ways: IAutoMovieGeometryPartSpaceCompiled.IWay[] = [];
  const routes = new Map<IAutoMoviePartSpace, ReturnType<typeof resolvePartWays>>();
  const owns: Map<IAutoMoviePartSpace, IOwn> = new Map();
  const assemblies = new Map<IAutoMoviePartUse, {
    readonly id: string;
    readonly result: ReturnType<typeof assemblePartModel>;
  }>();
  const fits = new Map<IAutoMoviePartOpening, {
    readonly compiled: IAutoMovieGeometryPartCompiled;
    readonly value: Pick<
      IAutoMovieGeometryPartSpaceCompiled.IOpening,
      "mountFrameInModel" | "cut" | "passageSite" | "basePassage" | "controls"
    > | null;
    readonly faults: readonly ILaidPartSpace.IFault[];
  }>();
  const active: Set<IAutoMoviePartSpace> = new Set();
  visit(input.space, [], [], identity());
  return {
    id: input.space.id,
    occurrences,
    openings,
    openingsByPath,
    layouts,
    ...(ways.length > 0 && { ways }),
    staticParts,
    replacedPaths,
  };

  function visit(
    space: IAutoMoviePartSpace,
    path: readonly string[],
    source: Path,
    world: IAutoMovieTransform,
  ): void {
    if (active.has(space)) {
      tell("cycle", source, `The space "${space.id}" contains itself.`, space.id);
      return;
    }
    active.add(space);
    place(space, path, source, world);
    install(space, path, source, world);
    const names: Set<string> = new Set();
    for (const [i, child] of (space.children ?? []).entries()) {
      const at: Path = [...source, "children", i];
      if (!named(names, child.name, at)) continue;
      const frame = framed(child.frame, at, child.name);
      if (frame)
        visit(child.space, [...path, child.name], [...at, "space"], compose(world, frame));
    }
    active.delete(space);
  }

  function place(
    space: IAutoMoviePartSpace,
    spacePath: readonly string[],
    source: Path,
    world: IAutoMovieTransform,
  ): void {
    const names: Set<string> = new Set();
    const cached = routes.get(space);
    const frames = !cached && space.ways?.length
      ? new Map<string, IAutoMovieTransform>() : undefined;
    for (const [i, { name, frame, use, along }] of space.places.entries()) {
      const at: Path = [...source, "places", i];
      if (!named(names, name, at)) continue;
      const local = framed(frame, at, name);
      if (!local) continue;
      const base = compose(world, local);
      if (along && !space.ways?.length)
        tell("reference", [...at, "along", "way"], "No such way in this space.", along.way);
      if (along && use.copies)
        tell("conflict", [...at, "along"], "A rest distance needs one named placement.", name);
      if (use.copies === undefined) {
        frames?.set(name, local);
        put(use, [...spacePath, name], at, base);
        continue;
      }
      if (use.course !== undefined) {
        tell("conflict", [...at, "use", "course"], "A placed use cannot declare both copies and a course.", name);
        continue;
      }
      const { copies, ...common } = use;
      for (const [j, copy] of copies.entries()) {
        const field = [...at, "use", "copies", j];
        if (!copy.key) {
          tell("range", [...field, "key"], "A placement copy needs a non-empty key.", copy.key);
          continue;
        }
        if (!copy.frame) {
          tell("missing", [...field, "frame"], "A placement copy has no join and needs its own frame.", copy.key);
          continue;
        }
        const offset = framed(copy.frame, field, copy.key);
        if (!offset) continue;
        const path = [...spacePath, name, copy.key];
        const supplied = input.resolveCopy?.([path.join("/")], path);
        const root = supplied ?? (copy.seed === undefined && copy.detail === undefined && !copy.values
          ? common
          : {
              ...common,
              ...(copy.seed !== undefined && { seed: copy.seed }),
              ...(copy.detail !== undefined && { detail: copy.detail }),
              ...(copy.values && { values: { ...common.values, ...copy.values } }),
            });
        put(root, path, field, compose(base, offset), "key");
      }
    }

    const own = cached ?? (frames && resolvePartWays(space, frames));
    if (own) {
      if (!cached) routes.set(space, own);
      for (const { kind, segments, reason, value } of own.faults)
        tell(kind, [...source, ...segments], reason, value);
      for (const { track, sections } of own.ways) {
        const path: IAutoMovieGeometryPartSpaceCompiled.IWay["path"] = spacePath.length
          ? [spacePath[0]!, ...spacePath.slice(1), track.id] : [track.id];
        ways.push({ path, track: { ...track, frame: { position: world.translation, rotation: world.rotation } }, sections });
        for (const { source: section, scene } of sections) {
          const key = JSON.stringify([...path, section.id]);
          for (const part of scene.parts)
            staticParts.push({ ...part, id: key + ":" + part.id,
              transform: part.transform ? compose(world, part.transform) : world });
        }
      }
    }

    function put(
      root: IAutoMoviePartUse,
      path: readonly string[],
      at: Path,
      worldFrame: IAutoMovieTransform,
      field = "name",
    ): void {
      const key = claim(path, at, field);
      if (key === undefined) return;
      const assembled = assemble(root, path, field === "key" ? at : [...at, "use"]);
      if (!assembled.value) return;
      const compiled = assembled.value;
      const replaced = stand(compiled, path, worldFrame, key);
      occurrences.push({
        path,
        spacePath,
        worldFrame,
        partFrame: transformToPartFrame(worldFrame),
        compiled,
        replaced,
        activeStatic: !replaced,
      });
    }
  }

  function install(
    space: IAutoMoviePartSpace,
    spacePath: readonly string[],
    source: Path,
    world: IAutoMovieTransform,
  ): void {
    let own: IOwn | undefined = owns.get(space);
    if (!own) owns.set(space, (own = layOwn(space)));
    for (const { kind, segments, reason, value } of own.faults)
      tell(kind, [...source, ...segments], reason, value);
    if (!own.laid) return;
    const { layout, openings: walls } = own.laid;
    const inSpace: IAutoMovieTransform = layout.frame
      ? of(layout.frame.position, layout.frame.rotation)
      : identity();
    const placed: IAutoMovieTransform = compose(world, inSpace);
    layouts.push({
      path: spacePath,
      layout: {
        ...layout,
        id: JSON.stringify([...spacePath, layout.id]),
        frame: { position: placed.translation, rotation: placed.rotation },
      },
    });
    for (const [i, wall] of walls) {
      const opening: IAutoMoviePartOpening = space.openings![i]!;
      const at: Path = [...source, "openings", i];
      const path: readonly string[] = [...spacePath, ...opening.path];
      const key = claim(path, at, "path");
      if (key === undefined) continue;
      const assembled = assemble(opening.use, path, [...at, "use"]);
      if (!assembled.value) continue;
      const compiled = assembled.value;
      const fitted = fit(opening, compiled, assembled.source, ring(own.cuts.get(i)!), at);
      if (!fitted) continue;
      const worldFrame: IAutoMovieTransform = compose(world, wall.frame);
      const modelWorldFrame: IAutoMovieTransform = compose(
        worldFrame,
        invertFrame(fitted.mountFrameInModel),
      );
      const scoped = (room: readonly string[]): readonly string[] => [
        ...spacePath,
        ...room,
      ];
      const [from, to] = wall.endpoints;
      const resolved: IAutoMovieGeometryPartSpaceCompiled.IOpening = {
        path,
        localPath: opening.path,
        spacePath,
        worldFrame,
        mountWorldFrame: worldFrame,
        mount: opening.mount,
        modelWorldFrame,
        wallThickness: wall.wallThickness,
        endpoints: [scoped(from), to && scoped(to)],
        compiled,
        replaced: stand(compiled, path, modelWorldFrame, key),
        ...fitted,
      };
      openings.push(resolved);
      openingsByPath[key] = resolved;
    }
  }

  /** A nested placement, a keyed copy and an opening share one replacement namespace. */
  function claim(path: readonly string[], at: Path, field: string): string | undefined {
    const key = JSON.stringify(path);
    if (occupied.has(key)) {
      tell("duplicate", [...at, field], "Another placement already occupies this path.", key);
      return undefined;
    }
    occupied.add(key);
    return key;
  }

  /** Enter the parts that stand still and tell whether a staged body stands for them. */
  function stand(
    compiled: IAutoMovieGeometryPartCompiled,
    path: readonly string[],
    frame: IAutoMovieTransform,
    key: string,
  ): boolean {
    if (asked.has(key)) {
      replacedPaths.push(path);
      return true;
    }
    for (const part of compiled.scene.parts)
      staticParts.push({
        ...part,
        id: `${key}:${part.id}`,
        transform: part.transform ? compose(frame, part.transform) : frame,
      });
    return false;
  }

  function assemble(
    root: IAutoMoviePartUse,
    path: readonly string[],
    at: Path,
  ): {
    readonly value: IAutoMovieGeometryPartCompiled | null;
    readonly source: IAutoMovieGeometryPartCompiled | null;
  } {
    const { resolve, resolveCompiled, resolveCopy, formsOf, bindings, units, detail } = input;
    const id = path.join("/");
    const from = (finding: Finding): Finding => ({
      ...finding,
      segments: [...at, ...finding.segments],
    });
    const supplied = input.assembleUse?.(root, path);
    if (supplied) {
      if (!supplied.success) issues.errors.push(...supplied.errors.map(from));
      if (supplied.warnings) issues.warnings.push(...supplied.warnings.map(from));
      return { value: supplied.value, source: null };
    }
    const cached = assemblies.get(root);
    if (cached) {
      const rebased = rebaseCachedResult(cached.result, cached.id, id);
      if (rebased) {
        if (!rebased.success) issues.errors.push(...rebased.errors.map(from));
        if (rebased.warnings) issues.warnings.push(...rebased.warnings.map(from));
        return {
          value: rebased.value,
          source: cached.result.value,
        };
      }
    }
    // A caller may bind a reference or a keyed copy differently for each occurrence.
    let pathDependent = false;
    const result = assemblePartModel({
      id,
      root,
      mass: input.mass,
      resolve,
      resolveCompiled: resolveCompiled && ((name, occurrence) => {
        pathDependent = true;
        return resolveCompiled(name, occurrence, path);
      }),
      resolveCopy: resolveCopy && ((occurrence) => {
        pathDependent = true;
        return resolveCopy(occurrence, path);
      }),
      formsOf,
      bindings,
      units,
      detail,
    });
    if (!pathDependent && !cached)
      assemblies.set(root, { id, result });
    if (!result.success) issues.errors.push(...result.errors.map(from));
    if (result.warnings) issues.warnings.push(...result.warnings.map(from));
    return { value: result.value, source: !pathDependent ? result.value : null };
  }

  function fit(
    opening: IAutoMoviePartOpening,
    compiled: IAutoMovieGeometryPartCompiled,
    sourceCompiled: IAutoMovieGeometryPartCompiled | null,
    cut: Ring,
    at: Path,
  ): Pick<
    IAutoMovieGeometryPartSpaceCompiled.IOpening,
    "mountFrameInModel" | "cut" | "passageSite" | "basePassage" | "controls"
  > | null {
    if (sourceCompiled !== null) {
      const cachedFit = fits.get(opening);
      if (cachedFit && cachedFit.compiled === sourceCompiled) {
        for (const fault of cachedFit.faults)
          tell(fault.kind, [...at, ...fault.segments], fault.reason, fault.value);
        if (!cachedFit.value) return null;
        return {
          ...cachedFit.value,
          controls: cachedFit.value.controls.map(({ name }) => ({
            name,
            ...compiled.controls[name]!,
          })),
        };
      }
    }
    const localFaults: ILaidPartSpace.IFault[] = [];
    const { mount, passage } = opening;
    if (!Object.hasOwn(compiled.ports, mount))
      localFaults.push({
        kind: "reference",
        segments: ["mount"],
        reason: `The model has no port "${mount}".`,
        value: mount,
      });
    if (passage !== undefined && !Object.hasOwn(compiled.sites, passage))
      localFaults.push({
        kind: "reference",
        segments: ["passage"],
        reason: `The model has no site "${passage}".`,
        value: passage,
      });
    const names: Set<string> = new Set();
    for (const [i, name] of opening.controls.entries()) {
      const field: Path = ["controls", i];
      if (names.has(name))
        localFaults.push({
          kind: "duplicate",
          segments: field,
          reason: `The control "${name}" is named twice.`,
          value: name,
        });
      else if (!Object.hasOwn(compiled.controls, name))
        localFaults.push({
          kind: "reference",
          segments: field,
          reason: `The model has no control "${name}".`,
          value: name,
        });
      names.add(name);
    }
    let result: Pick<
      IAutoMovieGeometryPartSpaceCompiled.IOpening,
      "mountFrameInModel" | "cut" | "passageSite" | "basePassage" | "controls"
    > | null = null;
    if (localFaults.length === 0) {
      const mountFrameInModel: IAutoMovieTransform = compiled.ports[mount]!.restFrame;
      const basePassage: Ring | null = passage === undefined
        ? cut
        : passageRing(compiled.sites[passage]!, mountFrameInModel, cut);
      if (basePassage === null) {
        localFaults.push({
          kind: "range",
          segments: ["passage"],
          reason: `The site "${passage}" states no width and height above zero, or lies flat in the wall.`,
          value: passage!,
        });
      } else {
        result = {
          mountFrameInModel,
          cut,
          passageSite: passage ?? null,
          basePassage,
          controls: [...names].map((name) => ({ name, ...compiled.controls[name]! })),
        };
      }
    }
    for (const fault of localFaults)
      tell(fault.kind, [...at, ...fault.segments], fault.reason, fault.value);
    if (sourceCompiled !== null)
      fits.set(opening, { compiled: sourceCompiled, value: result, faults: localFaults });
    return result;
  }

  function named(names: Set<string>, name: string, at: Path): boolean {
    if (name && !names.has(name)) {
      names.add(name);
      return true;
    }
    tell(name ? "duplicate" : "range", [...at, "name"], name ? `The name "${name}" is taken.` : "A name cannot be empty.", name);
    return false;
  }

  function framed(
    frame: Parameters<typeof partFrameToTransform>[0],
    at: Path,
    name: string,
  ): IAutoMovieTransform | undefined {
    return issues.attempt("model.space", [...at, "frame"], () =>
      partFrameToTransform(frame, name),
    );
  }

  function tell(
    kind: IAutoMovieModelReader.Finding,
    segments: Path,
    reason: string,
    value: string | number | null = null,
  ): void {
    issues.tell("model.space", kind, segments, reason, value);
  }
}

/** Admit the openings of a space and lay out the walls that they stand in. */
function layOwn(space: IAutoMoviePartSpace): IOwn {
  const openings: readonly IAutoMoviePartOpening[] = space.openings ?? [];
  const faults: ILaidPartSpace.IFault[] = [];
  const cuts: Map<number, readonly IAutoMovieVector2[]> = new Map();
  const paths: Set<string> = new Set();
  for (const [i, { path, cut }] of openings.entries()) {
    const key: string = JSON.stringify(path);
    if (paths.has(key)) {
      faults.push({
        kind: "duplicate",
        segments: ["openings", i, "path"],
        reason: "An earlier statement fills this opening.",
        value: path.join("/"),
      });
      continue;
    }
    paths.add(key);
    const outer: IAutoMovieVector2[] = cut.map(([x, y]) => ({ x, y }));
    const failure = planarRegionFailure({ outer }, "cut");
    if (failure) {
      faults.push({
        kind: "range",
        segments: ["openings", i, "cut"],
        reason: failure.errors[0]!.reason,
        value: null,
      });
      continue;
    }
    cuts.set(i, measurePlanarArea(outer) < 0 ? outer.reverse() : outer);
  }
  if (space.layout) {
    let layout = space.layout;
    if (layout.space) {
      const { space: nested, ...ordinary } = layout;
      faults.push({
        kind: "unsupported", segments: ["layout", "space"], value: nested.id,
        reason: "A layout inside a part space cannot start another space. Use the containing space's children.",
      });
      layout = ordinary;
    }
    const laid: ILaidPartSpace = layPartSpace(layout, openings, cuts);
    return { cuts, laid, faults: [...faults, ...laid.faults] };
  }
  for (const i of cuts.keys())
    faults.push({
      kind: "reference",
      segments: ["openings", i, "path"],
      reason: "The space has no layout, so no wall holds this opening.",
      value: openings[i]!.path.join("/"),
    });
  return { cuts, laid: null, faults };
}

function ring(points: readonly IAutoMovieVector2[]): Ring {
  return points.map(({ x, y }) => [x, y]);
}

/**
 * The rectangle of a site, `width` about its origin and `height` from it up, seen in the
 * plane of the wall. A site that states neither takes the whole cut.
 */
function passageRing(
  { width, height, restFrame }: IAutoMovieGeometryPartCompiled.ISite,
  mount: IAutoMovieTransform,
  cut: Ring,
): Ring | null {
  if (width === undefined && height === undefined) return cut;
  if (width === undefined || height === undefined) return null;
  if (width <= 0 || height <= 0) return null;
  const inWall: IAutoMovieTransform = compose(invertFrame(mount), restFrame);
  const toWall = preparePoint({
    position: inWall.translation,
    rotation: inWall.rotation,
  });
  const halfWidth: number = width / 2;
  const p0 = toWall({ x: -halfWidth, y: 0, z: 0 });
  const p1 = toWall({ x: halfWidth, y: 0, z: 0 });
  const p2 = toWall({ x: halfWidth, y: height, z: 0 });
  const p3 = toWall({ x: -halfWidth, y: height, z: 0 });
  const corners: IAutoMovieVector2[] = [
    { x: p0.x, y: p0.y },
    { x: p1.x, y: p1.y },
    { x: p2.x, y: p2.y },
    { x: p3.x, y: p3.y },
  ];
  const area: number = measurePlanarArea(corners);
  if (area === 0) return null;
  return ring(area < 0 ? corners.reverse() : corners);
}

/**
 * Rebase a cached path-independent assembly result onto another occurrence id,
 * rewriting root-leaf material warnings and falling back to a fresh build when
 * any error, nested cause, or warning depends on the original occurrence id.
 */
function rebaseCachedResult(
  source: ReturnType<typeof assemblePartModel>,
  sourceId: string,
  targetId: string,
): ReturnType<typeof assemblePartModel> | undefined {
  if (source.success) {
    if (source.warnings?.some((w) => nestedCauseMentions(w, sourceId)))
      return undefined;
    return scopePartResult(source, targetId);
  }
  for (const error of source.errors) {
    if (findingMentions(error, sourceId)) return undefined;
  }
  const warnings: Finding[] = [];
  for (const warning of source.warnings ?? []) {
    if (nestedCauseMentions(warning, sourceId)) return undefined;
    const path = warning.segments;
    const field = path.at(-1);
    if (
      warning.producer !== "model.material" ||
      warning.kind !== "unsupported" ||
      (field !== "color" && field !== "roughness") ||
      path[0] !== "root"
    )
      return undefined;
    if (path.length === 3 && path[1] === "element") {
      if (warning.value !== sourceId) return undefined;
      const placed = unstatedPartLook(field, path, [targetId]);
      warnings.push({ ...warning, value: placed.value, reason: placed.reason });
    } else if (path.length > 3) {
      warnings.push(warning);
    } else {
      return undefined;
    }
  }
  return {
    ...source,
    value: source.value ? scopePartAssembly(source.value, targetId) : null,
    ...(warnings.length ? { warnings } : {}),
  };
}

function nestedCauseMentions(
  finding: { readonly causes?: readonly { readonly value?: unknown; readonly reason: string; readonly segments?: readonly (string | number)[]; readonly causes?: readonly unknown[] }[] },
  sourceId: string,
): boolean {
  if (!finding.causes?.length) return false;
  for (const cause of finding.causes)
    if (findingMentions(cause, sourceId)) return true;
  return false;
}

function findingMentions(
  finding: { readonly value?: unknown; readonly reason: string; readonly segments?: readonly (string | number)[]; readonly causes?: readonly unknown[] },
  sourceId: string,
): boolean {
  if (finding.value === sourceId || finding.reason.includes(sourceId))
    return true;
  if (finding.segments?.includes(sourceId)) return true;
  if (!finding.causes?.length) return false;
  for (const cause of finding.causes) {
    if (
      cause &&
      typeof cause === "object" &&
      "reason" in cause &&
      typeof cause.reason === "string" &&
      findingMentions(
        cause as { readonly value?: unknown; readonly reason: string; readonly segments?: readonly (string | number)[]; readonly causes?: readonly unknown[] },
        sourceId,
      )
    )
      return true;
  }
  return false;
}
