import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRegistry,
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentDeclaration,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentPlace,
  IAutoMovieEnvironmentSpaceLink,
  IAutoMovieModelPart,
  IAutoMovieModelReader,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartFrameAim,
  IAutoMoviePartOpening,
  IAutoMoviePartPlacement,
  IAutoMoviePartRef,
  IAutoMoviePartSpace,
  IAutoMoviePartUse,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector2,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import type { IAutoMovieGeometryPartSpaceCompiled } from "../../model/IAutoMovieGeometryPartSpaceCompiled";
import type { IAutoMovieGeometryPartSpaceInput } from "../../model/IAutoMovieGeometryPartSpaceInput";
import { asinBinary64 } from "../binary64/binary64Operations/asinBinary64";
import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { carrierCourse } from "../environment-runtime/carrierCourse";
import { environmentLayout } from "../environment-runtime/environmentLayout";
import type { IRidingPlaceNode } from "../environment-runtime/IRidingPlaceNode";
import { orderRidingPlaces } from "../environment-runtime/orderRidingPlaces";
import { resolveSpaceStations } from "../environment-runtime/resolveSpaceStations";
import { stationPathKey } from "../environment-runtime/stationPathKey";
import { holdsChoice } from "../family/holdsChoice";
import { weldDistance } from "../mesh-topology/weldDistance";
import { ModelIssues } from "../model-runtime/ModelIssues";
import { invertFrame } from "../model-runtime/invertFrame";
import { modelResult } from "../model-runtime/modelResult";
import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";
import { pathValue } from "../path-tree/pathValue";
import { preparePhysicalShapeBoundsFromFrame } from "../physical-bounds/preparePhysicalShapeBoundsFromFrame";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { planarRegionFailure } from "../planar-region/planarRegionFailure";
import { UNIT_TOLERANCE } from "../rig-reading/UNIT_TOLERANCE";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../rigid-transforms/transform/compose";
import { identity } from "../rigid-transforms/transform/identity";
import { of } from "../rigid-transforms/transform/of";
import { prepareAxisAngle } from "../rotation/quaternion/prepareAxisAngle";
import type { ILaidPartSpace } from "./ILaidPartSpace";
import { assemblePartModel } from "./assemblePartModel";
import { bindPartSpaceQuantities } from "./bindPartSpaceQuantities";
import { expandPartSpaceRepeat } from "./expandPartSpaceRepeat";
import { finishPartMass } from "./finishPartMass";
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
 * The layout of each declared space is laid out once and placed for every copy of it.
 * Child spaces and placements resolve by dependency regardless of declaration order. A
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
type PortRole = "support" | "base" | "aim" | "internal";

/** What every copy of one declared space shares, in the frame of that space. */
interface IOwn {
  readonly cuts: ReadonlyMap<number, readonly IAutoMovieVector2[]>;
  readonly laid: ILaidPartSpace | null;
  readonly faults: readonly ILaidPartSpace.IFault[];
}

interface ILayoutAnchors {
  readonly tree: IPathTree<string, IAutoMovieTransform>;
  readonly byEntry: ReadonlyMap<string, readonly string[]>;
}

interface ICachedChildFrame {
  readonly child: IAutoMoviePartSpace.IChild;
  readonly local: IAutoMovieTransform;
  readonly deps: readonly string[];
  readonly space: IAutoMoviePartSpace;
  readonly subMemo?: ISpaceMemo;
}

interface ICachedPlaceFrame {
  readonly place: IAutoMoviePartPlacement;
  readonly local: IAutoMovieTransform;
  readonly deps: readonly string[];
}

interface ISpaceMemo {
  readonly space: IAutoMoviePartSpace;
  readonly layout: IAutoMoviePartSpace["layout"];
  readonly children: Map<string, ICachedChildFrame>;
  readonly places: Map<string, ICachedPlaceFrame>;
}

interface IResolvedRepeatedMember {
  readonly key: string;
  readonly local: IAutoMovieTransform;
  readonly space: IAutoMoviePartSpace;
  readonly source: Path;
}

interface ICachedAssembly {
  readonly id: string;
  readonly omitted?: ReturnType<typeof assemblePartModel>;
  readonly full?: ReturnType<typeof assemblePartModel>;
}

interface ICopyBindings {
  readonly common: IAutoMoviePartUse;
  overrides?: Map<number, IAutoMoviePartUse>;
}

/** Dependency records of one immutable resolved space, retained only by its caller. */
export interface IPartSpacePreparation {
  readonly root: ISpaceMemo;
  readonly owns: Map<IAutoMoviePartSpace, IOwn>;
  readonly layoutAnchors: Map<IAutoMoviePartSpace, ILayoutAnchors>;
  readonly commonUses: Map<IAutoMoviePartUse, ICopyBindings>;
  readonly assemblies: Map<IAutoMoviePartUse, Map<string, ICachedAssembly>>;
  readonly pureScaleCache: bindPartSpaceQuantities.IPureScaleCache;
  readonly bindings: IAutoMovieGeometryPartSpaceInput["bindings"];
  readonly units: IAutoMovieGeometryPartSpaceInput["units"];
  readonly detail: IAutoMovieGeometryPartSpaceInput["detail"];
  readonly formsOf: IAutoMovieGeometryPartSpaceInput["formsOf"];
}

/** Internal sentinel aborting nested frame lookup after a cycle finding was already emitted. */
class CycleAbort {
  public readonly key: string;
  public constructor(key: string) {
    this.key = key;
  }
}

interface IPlacedCopy {
  readonly frame: IAutoMovieTransform;
  root?: IAutoMoviePartUse;
  compiled?: IAutoMovieGeometryPartCompiled | null;
}

interface ILocalSpaceContext {
  readonly space: IAutoMoviePartSpace;
  readonly spacePath: readonly string[];
  readonly source: Path;
  readonly prevMemo: ISpaceMemo | undefined;
  readonly nextMemo: ISpaceMemo;
  readonly placeIndexByName: Map<string, number>;
  readonly childIndexByName: Map<string, number>;
  readonly validPlaces: Set<number>;
  readonly validChildren: Set<number>;
  readonly placeState: Map<string, "visiting" | "resolved" | "failed">;
  readonly childState: Map<string, "visiting" | "resolved" | "failed">;
  readonly placeLocal: Map<string, IAutoMovieTransform>;
  readonly childLocal: Map<string, IAutoMovieTransform>;
  readonly childRepeated: Map<string, ReadonlyMap<string, IResolvedRepeatedMember>>;
  readonly placeCompiled: Map<string, IAutoMovieGeometryPartCompiled | null>;
  readonly placeCopyMap: Map<string, Map<string, number>>;
  readonly copyFrames: Map<string, Map<number, IPlacedCopy | null>>;
  readonly reusedChildren: Set<string>;
  readonly reusedPlaces: Set<string>;
  readonly visiting: string[];
  readonly cycleMembers: Set<string>;
}

function resolve(
  input: IAutoMovieGeometryPartSpaceInput,
  issues: ModelIssues,
): IAutoMovieGeometryPartSpaceCompiled {
  const hasExternalResolvers: boolean =
    input.resolve !== undefined ||
    input.resolveCompiled !== undefined ||
    input.resolveCopy !== undefined ||
    input.assembleUse !== undefined ||
    input.scaleOf !== undefined;
  const rawPrev: IPartSpacePreparation | undefined =
    !hasExternalResolvers && input.previous !== undefined
      ? input.previous.preparation
      : undefined;
  const prevRoot: IPartSpacePreparation | undefined =
    rawPrev !== undefined && rawPrev.formsOf === input.formsOf
      ? rawPrev
      : undefined;
  const sameAssemblers: boolean =
    prevRoot !== undefined &&
    prevRoot.bindings === input.bindings &&
    prevRoot.units === input.units &&
    prevRoot.detail === input.detail;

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
  const collectedLinks: IAutoMovieEnvironmentSpaceLink[] = [];
  const collectedStations: IAutoMovieGeometryPartSpaceCompiled.IStation[] = [];
  const collectedStationAnchors: IAutoMovieEnvironmentAnchor[] = [];
  const deferredStations: IAutoMovieGeometryPartSpaceCompiled.IDeferredStation[] = [];
  const pendingRides: {
    readonly id: string;
    readonly path: readonly [string, ...string[]];
    readonly parentSpacePath: readonly string[];
    readonly part: readonly [string, ...string[]];
    readonly port: string | null;
    readonly childWorld: IAutoMovieTransform;
    readonly source: Path;
  }[] = [];
  const routes = new Map<IAutoMoviePartSpace, ReturnType<typeof resolvePartWays>>();
  const wayCourses = new Map<IAutoMoviePartSpace, Map<string, ReturnType<typeof carrierCourse>>>();
  const wayCourseOf = (
    space: IAutoMoviePartSpace,
    wayId: string,
  ): ReturnType<typeof carrierCourse> | undefined => {
    let bucket = wayCourses.get(space);
    if (!bucket) {
      bucket = new Map();
      wayCourses.set(space, bucket);
    }
    if (bucket.has(wayId)) return bucket.get(wayId);
    const boundWays = (space.ways ?? []) as readonly IAutoMoviePartSpace.IWay[];
    const found = boundWays.find((w) => w.id === wayId);
    if (!found) return undefined;
    const course = carrierCourse(found);
    bucket.set(wayId, course);
    return course;
  };
  const prevOwns: ReadonlyMap<IAutoMoviePartSpace, IOwn> | undefined =
    sameAssemblers && prevRoot ? prevRoot.owns : undefined;
  const owns: Map<IAutoMoviePartSpace, IOwn> = new Map();
  const prevLayoutAnchors: ReadonlyMap<IAutoMoviePartSpace, ILayoutAnchors> | undefined =
    sameAssemblers && prevRoot ? prevRoot.layoutAnchors : undefined;
  const layoutAnchorCache: Map<IAutoMoviePartSpace, ILayoutAnchors> = new Map();
  const prevCommonUses: ReadonlyMap<IAutoMoviePartUse, ICopyBindings> | undefined =
    sameAssemblers && prevRoot ? prevRoot.commonUses : undefined;
  const commonUses: Map<IAutoMoviePartUse, ICopyBindings> = new Map();
  function copyUseOf(use: IAutoMoviePartUse, index: number): IAutoMoviePartUse {
    let family = commonUses.get(use);
    if (!family) {
      const previous = prevCommonUses?.get(use);
      if (previous) family = { common: previous.common };
      else {
        const { copies: _, ...common } = use;
        family = { common };
      }
      commonUses.set(use, family);
    }
    const copy = use.copies![index]!;
    const { common } = family;
    if (copy.seed === undefined && copy.detail === undefined && !copy.values)
      return common;
    // Each immutable declaration fixes the overrides at this index. Keep
    // separate bindings even for identical labels in different declarations.
    const overrides = family.overrides ??= new Map();
    const known = overrides.get(index);
    if (known) return known;
    const root = prevCommonUses?.get(use)?.overrides?.get(index) ?? {
      ...common,
      ...(copy.seed !== undefined && { seed: copy.seed }),
      ...(copy.detail !== undefined && { detail: copy.detail }),
      ...(copy.values && { values: { ...common.values, ...copy.values } }),
    };
    overrides.set(index, root);
    return root;
  }
  const scopeBindingCache = new Map<
    bindPartSpaceQuantities.IScope,
    {
      readonly key: string;
      readonly bindings: IAutoMovieGeometryPartSpaceInput["bindings"];
      readonly units: IAutoMovieGeometryPartSpaceInput["units"];
    }
  >();
  const prevAssemblies:
    | ReadonlyMap<IAutoMoviePartUse, ReadonlyMap<string, ICachedAssembly>>
    | undefined = sameAssemblers && prevRoot ? prevRoot.assemblies : undefined;
  const assemblies = new Map<IAutoMoviePartUse, Map<string, ICachedAssembly>>();
  const fits = new Map<IAutoMoviePartOpening, {
    readonly compiled: IAutoMovieGeometryPartCompiled;
    readonly value: Pick<
      IAutoMovieGeometryPartSpaceCompiled.IOpening,
      "mountFrameInModel" | "cut" | "passageSite" | "basePassage" | "controls"
    > | null;
    readonly faults: readonly ILaidPartSpace.IFault[];
  }>();
  /** Occurrence-scoped local contexts keyed by occurrence path so path-dependent resolvers see exact paths. */
  const occurrenceScopes = new Map<string, ILocalSpaceContext>();
  const active: Set<IAutoMoviePartSpace> = new Set();

  // Bind declared space quantities (`draw`, `values`, `bindings`, `seed`, `scale`) once before resolution.
  // Returns `input.space` untouched (zero frame reads) when no space carries quantities or scale.
  const boundSpace = bindPartSpaceQuantities(input.space, {
    bindings: input.bindings,
    units: input.units,
    ...(sameAssemblers && prevRoot ? { previous: prevRoot.pureScaleCache } : {}),
  });
  if (boundSpace.errors.length > 0) issues.errors.push(...boundSpace.errors);
  if (boundSpace.warnings.length > 0) issues.warnings.push(...boundSpace.warnings);

  const scopeKeys = new Map<readonly string[], string>();
  const childrenByName = new Map<IAutoMoviePartSpace, Map<string, IAutoMoviePartSpace.IChild>>();
  const rootMemo = visit(boundSpace.space, [], [], identity(), prevRoot?.root);

  // Resolve and topologically order riding child spaces (#8811), reporting cycles while keeping outside places intact.
  const ridingPlaces: IAutoMovieGeometryPartSpaceCompiled.IRidingPlace[] = [];
  if (pendingRides.length > 0) {
    const occurrenceByKey = new Map<string, IAutoMovieGeometryPartSpaceCompiled.IOccurrence>();
    for (const occ of occurrences) occurrenceByKey.set(stationPathKey(occ.path), occ);
    const rideIds = new Set<string>(pendingRides.map((r) => r.id));
    const rideMeta = new Map<
      string,
      {
        readonly path: readonly [string, ...string[]];
        readonly parentPath: readonly [string, ...string[]] | null;
        readonly part: readonly [string, ...string[]];
        readonly port: string | null;
        readonly replaced: boolean;
      }
    >();
    const nodes: IRidingPlaceNode[] = [];
    for (const ride of pendingRides) {
      const carrierId = stationPathKey(ride.part);
      const carrier = occurrenceByKey.get(carrierId);
      if (!carrier) {
        tell(
          "reference",
          [...ride.source, "part"],
          `Riding place "${ride.id}" references missing carrying part "${carrierId}".`,
          carrierId,
        );
        continue;
      }
      let carrierWorld: IAutoMovieTransform = carrier.worldFrame;
      if (ride.port !== null) {
        const portSpec = Object.hasOwn(carrier.compiled.ports, ride.port)
          ? carrier.compiled.ports[ride.port]
          : undefined;
        if (!portSpec) {
          tell(
            "reference",
            [...ride.source, "port"],
            `Carrying part "${carrierId}" has no public port "${ride.port}".`,
            ride.port,
          );
          continue;
        }
        carrierWorld = compose(carrier.worldFrame, portSpec.restFrame);
      }
      const rel: IAutoMovieTransform = compose(invertFrame(carrierWorld), ride.childWorld);
      // The owning place is a tuple. A literal slash in a sibling name
      // must not create a parent or alias the path of a repeated child.
      const parentKey = stationPathKey(ride.parentSpacePath);
      const parentId: string | null =
        ride.parentSpacePath.length > 0 && rideIds.has(parentKey) ? parentKey : null;
      const parentPath =
        parentId !== null
          ? (ride.parentSpacePath as readonly [string, ...string[]])
          : null;
      rideMeta.set(ride.id, {
        path: ride.path,
        parentPath,
        part: ride.part,
        port: ride.port,
        replaced: carrier.replaced,
      });
      nodes.push({
        id: ride.id,
        parent: parentId,
        part: ride.part,
        port: ride.port,
        restOffset: { position: rel.translation, rotation: rel.rotation },
      });
    }
    const ordered = orderRidingPlaces(nodes);
    for (const fault of ordered.faults) {
      tell("cycle", fault.segments, fault.message, fault.segments.join("/"));
    }
    for (const node of ordered.order) {
      const meta = rideMeta.get(node.id)!;
      ridingPlaces.push({
        path: meta.path,
        parentPath: meta.parentPath,
        part: meta.part,
        port: meta.port,
        restOffset: node.restOffset,
        replaced: meta.replaced,
      });
    }
  }

  const compiled: IAutoMovieGeometryPartSpaceCompiled = {
    id: input.space.id,
    occurrences,
    openings,
    openingsByPath,
    layouts,
    ...(ways.length > 0 && { ways }),
    ...(ridingPlaces.length > 0 && { ridingPlaces }),
    ...(collectedLinks.length > 0 && { links: collectedLinks }),
    ...(collectedStations.length > 0 && { stations: collectedStations }),
    ...(collectedStationAnchors.length > 0 && {
      stationAnchors: collectedStationAnchors,
    }),
    ...(deferredStations.length > 0 && { deferredStations }),
    staticParts,
    replacedPaths,
  };
  if (rootMemo && !hasExternalResolvers) {
    // Expose the retained dependencies on the result. They are deliberately
    // outside the scene data serialized by the compiler or compared on undo.
    Object.defineProperty(compiled, "preparation", {
      enumerable: false,
      value: Object.freeze<IPartSpacePreparation>({
        root: rootMemo,
        owns,
        layoutAnchors: layoutAnchorCache,
        commonUses,
        assemblies,
        pureScaleCache: boundSpace.pureScaleCache,
        bindings: input.bindings,
        units: input.units,
        detail: input.detail,
        formsOf: input.formsOf,
      }),
    });
  }
  return compiled;

  function visit(
    space: IAutoMoviePartSpace,
    spacePath: readonly string[],
    source: Path,
    world: IAutoMovieTransform,
    prevMemo?: ISpaceMemo,
  ): ISpaceMemo | undefined {
    if (active.has(space)) {
      tell("cycle", source, `The space "${space.id}" contains itself.`, space.id);
      return undefined;
    }
    active.add(space);
    const scopeKey: string = JSON.stringify(spacePath);
    const prebuilt = occurrenceScopes.get(scopeKey);
    const ctx = prebuilt && prebuilt.space === space
      ? adoptOccurrenceScope(prebuilt, prevMemo)
      : createContext(space, spacePath, source, prevMemo, true);
    occurrenceScopes.set(scopeKey, ctx);
    const occStart: number = occurrences.length;
    const layoutStart: number = layouts.length;
    // Resolve placements and emit static/compiled occurrences in authored order.
    emitPlaces(ctx, world);
    install(space, spacePath, source, world);
    // Collect occurrence-scoped inter-space links (#8813) so repeated spaces never share links.
    for (const link of space.links ?? []) {
      const scopeTuple = (tuple: readonly [string, ...string[]]): readonly [string, ...string[]] =>
        spacePath.length > 0
          ? [spacePath[0]!, ...spacePath.slice(1), ...tuple]
          : tuple;
      collectedLinks.push({
        ...link,
        id: spacePath.length > 0 ? stationPathKey([...spacePath, link.id]) : link.id,
        from: scopeTuple(link.from),
        to: scopeTuple(link.to),
        ...(link.control ? { control: scopeTuple(link.control) } : {}),
      });
    }
    // Resolve all children's local frames in dependency order (any authored order works).
    const childList = space.children ?? [];
    for (const [i, child] of childList.entries()) {
      if (!ctx.validChildren.has(i)) continue;
      if ("repeat" in child && child.repeat !== undefined) {
        resolveRepeatedChild(ctx, child, i, true);
      } else {
        resolveChildLocal(ctx, child.name, true);
      }
    }
    // Emit children in deterministic authored order.
    for (const [i, child] of childList.entries()) {
      if (!ctx.validChildren.has(i)) continue;
      const at: Path = [...source, "children", i];
      if ("repeat" in child && child.repeat !== undefined) {
        const members = ctx.childRepeated.get(child.name);
        if (!members) continue;
        for (const member of members.values()) {
          const memberPath: readonly [string, ...string[]] =
            spacePath.length > 0
              ? [spacePath[0]!, ...spacePath.slice(1), child.name, member.key]
              : [child.name, member.key];
          const memberWorld: IAutoMovieTransform = compose(world, member.local);
          if (child.ride) {
            const partPath: readonly [string, ...string[]] =
              spacePath.length > 0
                ? [spacePath[0]!, ...spacePath.slice(1), ...child.ride.part]
                : child.ride.part;
            pendingRides.push({
              id: stationPathKey(memberPath),
              path: memberPath,
              parentSpacePath: spacePath,
              part: partPath,
              port: child.ride.port ?? null,
              childWorld: memberWorld,
              source: [...at, "ride"],
            });
          }
          visit(
            member.space,
            memberPath,
            member.source,
            memberWorld,
            undefined,
          );
        }
        continue;
      }
      const local = ctx.childLocal.get(child.name);
      if (!local) continue;
      const childPath: readonly [string, ...string[]] =
        spacePath.length > 0
          ? [spacePath[0]!, ...spacePath.slice(1), child.name]
          : [child.name];
      const childWorld: IAutoMovieTransform = compose(world, local);
      if (child.ride) {
        const partPath: readonly [string, ...string[]] =
          spacePath.length > 0
            ? [spacePath[0]!, ...spacePath.slice(1), ...child.ride.part]
            : child.ride.part;
        pendingRides.push({
          id: stationPathKey(childPath),
          path: childPath,
          parentSpacePath: spacePath,
          part: partPath,
          port: child.ride.port ?? null,
          childWorld,
          source: [...at, "ride"],
        });
      }
      const prevSubMemo = ctx.prevMemo?.children.get(child.name)?.subMemo;
      const subMemo = visit(
        child.space,
        childPath,
        [...at, "space"],
        childWorld,
        prevSubMemo,
      );
      const cached = ctx.nextMemo.children.get(child.name);
      if (cached && subMemo) {
        ctx.nextMemo.children.set(child.name, { ...cached, subMemo });
      }
    }
    if (space.stations?.length) {
      const toWorldPoint = preparePoint({
        position: world.translation,
        rotation: world.rotation,
      });
      const worldStations: readonly IAutoMoviePartSpace.IStation[] = space.stations.map((st) =>
        st.focus !== undefined && !Array.isArray(st.focus)
          ? { ...st, focus: toWorldPoint(st.focus as IAutoMovieVector3) }
          : st,
      );
      if (layouts.length > layoutStart) {
        // Layout-backed spaces (e.g. environmentFurnishing rooms) publish their real anchor
        // frames only after `environmentLayout` resolves models; defer station resolution there.
        const scopeTuple = (
          tuple: readonly [string, ...string[]],
        ): readonly [string, ...string[]] =>
          spacePath.length > 0
            ? [spacePath[0]!, ...spacePath.slice(1), ...tuple]
            : tuple;
        deferredStations.push({
          spacePath,
          basePath: [...source, "stations"],
          stations: worldStations.map((st) => ({
            ...st,
            anchor: scopeTuple(st.anchor),
            ...(Array.isArray(st.focus)
              ? { focus: scopeTuple(st.focus as readonly [string, ...string[]]) }
              : {}),
          })),
        });
      } else {
        const stationAnchorsMap: Map<string, IAutoMovieRigidTransform> = new Map();
        for (const [name, local] of ctx.placeLocal) {
          const w: IAutoMovieTransform = compose(world, local);
          stationAnchorsMap.set(stationPathKey([name]), { position: w.translation, rotation: w.rotation });
        }
        for (let oi: number = occStart; oi < occurrences.length; ++oi) {
          const occ = occurrences[oi]!;
          if (occ.path.length <= spacePath.length) continue;
          const localPath = occ.path.slice(spacePath.length);
          const relName = stationPathKey(localPath);
          const w: IAutoMovieTransform = occ.worldFrame;
          stationAnchorsMap.set(relName, { position: w.translation, rotation: w.rotation });
          for (const [portName, portSpec] of Object.entries(occ.compiled.ports)) {
            const pw: IAutoMovieTransform = compose(w, portSpec.restFrame);
            stationAnchorsMap.set(stationPathKey([...localPath, portName]), {
              position: pw.translation,
              rotation: pw.rotation,
            });
          }
          for (const [siteName, siteSpec] of Object.entries(occ.compiled.sites)) {
            const sw: IAutoMovieTransform = compose(w, siteSpec.restFrame);
            stationAnchorsMap.set(stationPathKey([...localPath, siteName]), {
              position: sw.translation,
              rotation: sw.rotation,
            });
          }
        }
        for (const [childName, local] of ctx.childLocal) {
          const cw: IAutoMovieTransform = compose(world, local);
          stationAnchorsMap.set(stationPathKey([childName]), { position: cw.translation, rotation: cw.rotation });
        }
        const stationSolids: { readonly id: string; readonly bounds: IAutoMovieWorldBounds }[] = [];
        const needsBounds: boolean = worldStations.some((station) => station.clearArea !== undefined);
        for (let oi: number = occStart; needsBounds && oi < occurrences.length; ++oi) {
          const occ = occurrences[oi]!;
          if (!occ.activeStatic) continue;
          for (const solidList of Object.values(occ.compiled.solids)) {
            for (const solid of solidList) {
              const shapeWorld: IAutoMovieTransform = compose(occ.worldFrame, {
                translation: solid.transform.position,
                rotation: solid.transform.rotation,
                scale: { x: 1, y: 1, z: 1 },
              });
              const bounds: IAutoMovieWorldBounds = preparePhysicalShapeBoundsFromFrame(solid)(
                shapeWorld.translation,
                shapeWorld.rotation,
              );
              stationSolids.push({ id: `${occ.path.join("/")}:${solid.id}`, bounds });
            }
          }
        }
        const resolvedStations = resolveSpaceStations({
          stations: worldStations,
          anchors: stationAnchorsMap,
          solids: stationSolids,
          basePath: [...source, "stations"],
        });
        for (const fault of resolvedStations.faults) {
          const kind: Finding["kind"] = fault.message.includes("missing")
            ? "reference"
            : fault.message.includes("duplicate")
              ? "duplicate"
              : fault.message.includes("overlaps")
                ? "conflict"
                : "range";
          tell(kind, fault.segments, fault.message, fault.segments.join("/"));
        }
        for (const st of resolvedStations.stations) {
          const stPath: readonly [string, ...string[]] =
            spacePath.length > 0
              ? [spacePath[0]!, ...spacePath.slice(1), st.id]
              : [st.id];
          collectedStations.push({
            path: stPath,
            id: st.id,
            frame: st.frame,
            sites: st.sites,
            clearAreaBounds: st.clearAreaBounds,
            overlaps: st.overlaps,
          });
        }
        for (const anchor of resolvedStations.anchors) {
          const anchorPath: readonly [string, ...string[]] =
            spacePath.length > 0
              ? [spacePath[0]!, ...spacePath.slice(1), ...anchor.path]
              : anchor.path;
          collectedStationAnchors.push({ path: anchorPath, frame: anchor.frame });
        }
      }
    }
    active.delete(space);
    return ctx.nextMemo;
  }

  function createContext(
    space: IAutoMoviePartSpace,
    spacePath: readonly string[],
    source: Path,
    prevMemo: ISpaceMemo | undefined,
    reportNames: boolean,
  ): ILocalSpaceContext {
    const placeIndexByName = new Map<string, number>();
    const childIndexByName = new Map<string, number>();
    const validPlaces = new Set<number>();
    const validChildren = new Set<number>();
    const placeNames = new Set<string>();
    for (const [i, item] of space.places.entries()) {
      const at: Path = [...source, "places", i];
      if (reportNames ? named(placeNames, item.name, at) : (!!item.name && !placeNames.has(item.name))) {
        placeNames.add(item.name);
        placeIndexByName.set(item.name, i);
        validPlaces.add(i);
      }
    }
    const childNames = new Set<string>();
    for (const [i, child] of (space.children ?? []).entries()) {
      const at: Path = [...source, "children", i];
      if (reportNames ? named(childNames, child.name, at) : (!!child.name && !childNames.has(child.name))) {
        childNames.add(child.name);
        childIndexByName.set(child.name, i);
        validChildren.add(i);
      }
    }
    return {
      space,
      spacePath,
      source,
      prevMemo,
      nextMemo: {
        space,
        layout: space.layout,
        children: new Map(),
        places: new Map(),
      },
      placeIndexByName,
      childIndexByName,
      validPlaces,
      validChildren,
      placeState: new Map(),
      childState: new Map(),
      placeLocal: new Map(),
      childLocal: new Map(),
      childRepeated: new Map(),
      placeCompiled: new Map(),
      placeCopyMap: new Map(),
      copyFrames: new Map(),
      reusedChildren: new Set(),
      reusedPlaces: new Set(),
      visiting: [],
      cycleMembers: new Set(),
    };
  }

  /** Report duplicate/empty names on an occurrence context pre-created for a `by`/`on` port query. */
  function adoptOccurrenceScope(
    existing: ILocalSpaceContext,
    prevMemo: ISpaceMemo | undefined,
  ): ILocalSpaceContext {
    const placeNames = new Set<string>();
    for (const [i, item] of existing.space.places.entries()) {
      named(placeNames, item.name, [...existing.source, "places", i]);
    }
    const childNames = new Set<string>();
    for (const [i, child] of (existing.space.children ?? []).entries()) {
      named(childNames, child.name, [...existing.source, "children", i]);
    }
    return prevMemo === existing.prevMemo ? existing : { ...existing, prevMemo };
  }

  /**
   * Check if a cached child/place frame from `prevMemo` can be reused without re-reading
   * its `frame` or `place` declaration.
   */
  function canReuseDeps(
    ctx: ILocalSpaceContext,
    deps: readonly string[],
    reportErrors: boolean,
  ): boolean {
    if (!ctx.prevMemo) return false;
    for (const dep of deps) {
      if (dep === "$layout") {
        if (ctx.space.layout !== ctx.prevMemo.layout || ctx.space.openings !== ctx.prevMemo.space.openings) return false;
      } else if (dep === "$assembler") {
        if (!sameAssemblers) return false;
      } else if (dep.startsWith("child:")) {
        const name = dep.slice(6);
        const idx = ctx.childIndexByName.get(name);
        if (idx === undefined) return false;
        const currChild = ctx.space.children![idx]!;
        if ("repeat" in currChild && currChild.repeat !== undefined) return false;
        const resolved = resolveChildLocal(ctx, name, reportErrors);
        if (!resolved || !ctx.reusedChildren.has(name)) return false;
        const prevChild = ctx.prevMemo.children.get(name);
        if (!prevChild || currChild.space !== prevChild.space) return false;
      } else if (dep.startsWith("place:")) {
        if (!sameAssemblers) return false;
        const name = dep.slice(6);
        const idx = ctx.placeIndexByName.get(name);
        if (idx === undefined) return false;
        const resolved = resolvePlaceLocal(ctx, name, reportErrors);
        if (!resolved || !ctx.reusedPlaces.has(name)) return false;
        const currPlace = ctx.space.places[idx]!;
        const prevPlace = ctx.prevMemo.places.get(name);
        // A copy can face a sibling independently of its parent's own placement.
        if (!prevPlace || currPlace !== prevPlace.place || currPlace.use.copies) return false;
      } else {
        return false;
      }
    }
    return true;
  }

  function resolvePlaceLocal(
    ctx: ILocalSpaceContext,
    name: string,
    reportErrors: boolean,
  ): IAutoMovieTransform | undefined {
    const existingState = ctx.placeState.get(name);
    if (existingState === "resolved") return ctx.placeLocal.get(name);
    if (existingState === "failed") return undefined;

    const visitKey = `place:${name}`;
    if (existingState === "visiting") {
      reportCycle(ctx, visitKey, reportErrors);
      throw new CycleAbort(visitKey);
    }

    const index = ctx.placeIndexByName.get(name);
    if (index === undefined) return undefined;
    const entry = ctx.space.places[index]!;
    const at: Path = [...ctx.source, "places", index];
    const rawEntry = entry as {
      readonly frame?: IAutoMoviePartDeclaredFrame;
      readonly along?: {
        readonly way: string;
        readonly rest: number;
        readonly site?: string;
      };
    };

    // Try incremental reuse before reading entry.frame!
    const prevPlace = ctx.prevMemo?.places.get(name);
    if (
      prevPlace &&
      prevPlace.place === entry &&
      ((rawEntry.along === undefined && entry.atStop === undefined) ||
        ctx.space.ways === ctx.prevMemo?.space.ways)
    ) {
      ctx.placeState.set(name, "visiting");
      ctx.visiting.push(visitKey);
      let reusable = false;
      try {
        reusable = canReuseDeps(ctx, prevPlace.deps, reportErrors);
      } catch (err) {
        if (err instanceof CycleAbort) {
          ctx.visiting.pop();
          ctx.placeState.set(name, "failed");
          if (ctx.cycleMembers.has(visitKey)) return undefined;
          throw err;
        }
        throw err;
      }
      ctx.visiting.pop();
      if (reusable) {
        // A retained frame still reads the same models in dependency order
        // so that the occurrence findings match a fresh assembly.
        if (entry.atStop !== undefined) {
          const index = ctx.placeIndexByName.get(entry.atStop.car)!;
          placedModel(ctx, ctx.space.places[index]!);
          placedModel(ctx, entry);
        } else if (rawEntry.along?.site !== undefined) placedModel(ctx, entry);
        ctx.placeState.set(name, "resolved");
        ctx.placeLocal.set(name, prevPlace.local);
        ctx.reusedPlaces.add(name);
        ctx.nextMemo.places.set(name, prevPlace);
        return prevPlace.local;
      }
    }

    ctx.placeState.set(name, "visiting");
    ctx.visiting.push(visitKey);
    const deps = new Set<string>();
    try {
      let local: IAutoMovieTransform | undefined;
      if (rawEntry.frame !== undefined) {
        if (boundSpace.failedPrefixes.has(JSON.stringify([...at, "frame"]))) {
          ctx.placeState.set(name, "failed");
          return undefined;
        }
        const aimResolver = makeResolveAim(ctx, deps);
        const resolvedFrame = rawEntry.frame;
        local = reportErrors
          ? framed(resolvedFrame, at, name, aimResolver)
          : tryFramedSilent(resolvedFrame, name, aimResolver);
      } else if (rawEntry.along !== undefined) {
        if (boundSpace.failedPrefixes.has(JSON.stringify([...at, "along"]))) {
          ctx.placeState.set(name, "failed");
          return undefined;
        }
        const along = rawEntry.along;
        if (entry.use.copies !== undefined) {
          if (reportErrors)
            tell("conflict", [...at, "along"], "A rest distance needs one named placement.", name);
          ctx.placeState.set(name, "failed");
          return undefined;
        }
        const course = wayCourseOf(ctx.space, along.way);
        if (course === undefined) {
          if (reportErrors)
            tell("reference", [...at, "along", "way"], "No such way in this space.", along.way);
          ctx.placeState.set(name, "failed");
          return undefined;
        }
        if (
          !course ||
          (course.length !== null && !(course.length > 0 && course.length < Infinity))
        ) {
          ctx.placeState.set(name, "failed");
          return undefined;
        }
        const validRest: boolean =
          Math.abs(along.rest) < Infinity &&
          (course.length === null || (along.rest >= 0 && along.rest <= course.length));
        if (!validRest) {
          if (reportErrors)
            tell("range", [...at, "along", "rest"], "Rest is outside the way.", along.rest);
          ctx.placeState.set(name, "failed");
          return undefined;
        }
        const pose = course.car(along.rest);
        const onTrack: IAutoMovieTransform = of(pose.position, pose.rotation);
        if (along.site !== undefined) {
          deps.add("$assembler");
          const compiled = placedModel(ctx, entry);
          if (!compiled) {
            ctx.placeState.set(name, "failed");
            return undefined;
          }
          if (!Object.hasOwn(compiled.sites, along.site)) {
            if (reportErrors) {
              const available = Object.keys(compiled.sites);
              tell(
                "reference",
                [...at, "along", "site"],
                `Placed part "${name}" has no site "${along.site}". Available sites: ${available.join(", ")}.`,
                along.site,
              );
            }
            ctx.placeState.set(name, "failed");
            return undefined;
          }
          const site = compiled.sites[along.site]!;
          local = compose(onTrack, invertFrame(site.restFrame));
        } else {
          local = onTrack;
        }
      } else if (entry.atStop !== undefined) {
        const binding = entry.atStop as IAutoMoviePartPlacement.IStopBinding;
        const path: Path = [...at, "atStop"];
        if (!boundSpace.failedPrefixes.has(JSON.stringify(path))) {
          deps.add("$assembler");
          deps.add(`place:${binding.car}`);
          local = atStop(ctx, entry, binding, path, reportErrors);
        }
      } else {
        if (reportErrors)
          tell(
            "missing",
            [...at, "frame"],
            `Placement "${name}" needs a frame, a way or a stop.`,
            name,
          );
        ctx.placeState.set(name, "failed");
        return undefined;
      }
      if (!local) {
        ctx.placeState.set(name, "failed");
        return undefined;
      }
      ctx.placeState.set(name, "resolved");
      ctx.placeLocal.set(name, local);
      ctx.nextMemo.places.set(name, {
        place: entry,
        local,
        deps: [...deps],
      });
      return local;
    } catch (err) {
      if (err instanceof CycleAbort) {
        ctx.placeState.set(name, "failed");
        if (ctx.cycleMembers.has(visitKey)) return undefined;
        throw err;
      }
      throw err;
    } finally {
      ctx.visiting.pop();
    }
  }

  function placedModel(
    ctx: ILocalSpaceContext,
    entry: IAutoMoviePartPlacement,
  ): IAutoMovieGeometryPartCompiled | undefined {
    const { name, use } = entry;
    const known = ctx.placeCompiled.get(name);
    if (known !== undefined) return known ?? undefined;
    const index: number = ctx.placeIndexByName.get(name)!;
    const { value } = assemble(
      use, [...ctx.spacePath, name], [...ctx.source, "places", index, "use"], ctx.spacePath,
    );
    ctx.placeCompiled.set(name, value);
    return value ?? undefined;
  }

  function atStop(
    ctx: ILocalSpaceContext,
    entry: IAutoMoviePartPlacement,
    binding: IAutoMoviePartPlacement.IStopBinding,
    path: Path,
    reportErrors: boolean,
  ): IAutoMovieTransform | undefined {
    const { way, stop, car, boarding, edge, side, gap = 0 } = binding;
    const route = ctx.space.ways?.find((one) => one.id === way);
    const station = route?.stops?.find((one) => one.id === stop);
    const index = ctx.placeIndexByName.get(car);
    const moving = index === undefined ? undefined : ctx.space.places[index];
    let valid: boolean = true;
    function reject(kind: IAutoMovieModelReader.Finding, field: string, reason: string, value: string | number): void {
      valid = false;
      if (reportErrors) tell(kind, [...path, field], reason, value);
    }
    if (entry.use.copies !== undefined)
      reject("conflict", "edge", "One stop needs one fixed placement.", entry.name);
    if (!route) reject("reference", "way", "No such way in this space.", way);
    else if (!station) reject("reference", "stop", "No such stop on this way.", stop);
    else if (station.place !== entry.name)
      reject("conflict", "stop", `This stop names "${station.place}" as its platform.`, stop);
    if (!moving || moving.along?.way !== way)
      reject("reference", "car", "Name a car travelling along this way.", car);
    if (gap < 0) reject("range", "gap", "The boarding gap cannot be negative.", gap);
    if (!valid || !station || !moving?.along) return undefined;
    const course = wayCourseOf(ctx.space, way);
    const { at } = station;
    if (!course || typeof at !== "number" || Math.abs(at) === Infinity ||
      (course.length !== null && (at < 0 || at > course.length))) return undefined;
    if (!resolvePlaceLocal(ctx, car, reportErrors)) return undefined;
    const model = placedModel(ctx, moving);
    if (!model) return undefined;
    const site = Object.hasOwn(model.sites, boarding) ? model.sites[boarding] : undefined;
    if (!site) reject("reference", "boarding", `Car "${car}" has no boarding site "${boarding}".`, boarding);
    const port = resolvePlacedPartPort(ctx, entry, identity(), [edge], "base", [...path, "edge"], reportErrors);
    if (!site || !port) return undefined;

    // The running site follows the way. The boarding site sets the
    // midpoint, and the selected side sets the axes.
    const runs = moving.along.site;
    const point = runs === undefined ? site.restFrame.translation
      : compose(invertFrame(model.sites[runs]!.restFrame), site.restFrame).translation;
    const sign: number = side === "+x" ? 1 : -1;
    const pose = course.car(at);
    const target = of(
      { ...point, x: point.x + sign * gap },
      prepareAxisAngle({ x: 0, y: 1, z: 0 })(sign * 90),
    );
    return compose(of(pose.position, pose.rotation), compose(target, invertFrame(port)));
  }

  function resolveChildLocal(
    ctx: ILocalSpaceContext,
    name: string,
    reportErrors: boolean,
  ): IAutoMovieTransform | undefined {
    const existingState = ctx.childState.get(name);
    if (existingState === "resolved") return ctx.childLocal.get(name);
    if (existingState === "failed") return undefined;

    const visitKey = `child:${name}`;
    if (existingState === "visiting") {
      reportCycle(ctx, visitKey, reportErrors);
      throw new CycleAbort(visitKey);
    }

    const index = ctx.childIndexByName.get(name);
    if (index === undefined) return undefined;
    const child = ctx.space.children![index]!;
    const at: Path = [...ctx.source, "children", index];
    if (boundSpace.failedPrefixes.has(JSON.stringify([...at, "scale"]))) {
      ctx.childState.set(name, "failed");
      return undefined;
    }

    // Check incremental reuse BEFORE accessing `child.frame` or `child.place`!
    const prevChild = ctx.prevMemo?.children.get(name);
    if (prevChild && prevChild.child === child) {
      ctx.childState.set(name, "visiting");
      ctx.visiting.push(visitKey);
      let reusable = false;
      try {
        reusable = canReuseDeps(ctx, prevChild.deps, reportErrors);
      } catch (err) {
        if (err instanceof CycleAbort) {
          ctx.visiting.pop();
          ctx.childState.set(name, "failed");
          if (ctx.cycleMembers.has(visitKey)) return undefined;
          throw err;
        }
        throw err;
      }
      ctx.visiting.pop();
      if (reusable) {
        ctx.childState.set(name, "resolved");
        ctx.childLocal.set(name, prevChild.local);
        ctx.reusedChildren.add(name);
        ctx.nextMemo.children.set(name, prevChild);
        return prevChild.local;
      }
    }

    ctx.childState.set(name, "visiting");
    ctx.visiting.push(visitKey);
    const deps = new Set<string>();
    try {
      const raw = child as {
        readonly frame?: IAutoMoviePartDeclaredFrame;
        readonly place?: IAutoMovieEnvironmentPlace;
      };
      const declaredFrame = raw.frame;
      const declaredPlace = raw.place;
      const hasFrame: boolean = declaredFrame !== undefined;
      const hasPlace: boolean = declaredPlace !== undefined;
      if (hasFrame && hasPlace) {
        if (reportErrors) {
          const frameLoc = [...at, "frame"].join("/");
          const placeLoc = [...at, "place"].join("/");
          tell(
            "conflict",
            [...at, "place"],
            `Child space "${child.name}" cannot state both frame (${frameLoc}) and place (${placeLoc}).`,
            child.name,
          );
        }
        ctx.childState.set(name, "failed");
        return undefined;
      }
      if (!hasFrame && !hasPlace) {
        if (reportErrors) {
          tell(
            "missing",
            [...at, "frame"],
            `Child space "${child.name}" must state either a frame or a place.`,
            child.name,
          );
        }
        ctx.childState.set(name, "failed");
        return undefined;
      }

      let local: IAutoMovieTransform | undefined;
      if (hasFrame) {
        if (boundSpace.failedPrefixes.has(JSON.stringify([...at, "frame"]))) {
          ctx.childState.set(name, "failed");
          return undefined;
        }
        const aimResolver = makeResolveAim(ctx, deps);
        local = reportErrors
          ? framed(declaredFrame!, at, child.name, aimResolver)
          : tryFramedSilent(declaredFrame!, child.name, aimResolver);
      } else {
        if (boundSpace.failedPrefixes.has(JSON.stringify([...at, "place"]))) {
          ctx.childState.set(name, "failed");
          return undefined;
        }
        local = resolveChildPlace(ctx, child, declaredPlace!, at, deps, reportErrors);
      }

      if (!local) {
        ctx.childState.set(name, "failed");
        return undefined;
      }
      ctx.childState.set(name, "resolved");
      ctx.childLocal.set(name, local);
      ctx.nextMemo.children.set(name, {
        child,
        local,
        deps: [...deps],
        space: child.space,
      });
      return local;
    } catch (err) {
      if (err instanceof CycleAbort) {
        ctx.childState.set(name, "failed");
        if (ctx.cycleMembers.has(visitKey)) return undefined;
        throw err;
      }
      throw err;
    } finally {
      ctx.visiting.pop();
    }
  }

  function resolveChildPlace(
    ctx: ILocalSpaceContext,
    child: IAutoMoviePartSpace.IChild,
    placeSpec: IAutoMovieEnvironmentPlace,
    at: Path,
    deps: Set<string>,
    reportErrors: boolean,
  ): IAutoMovieTransform | undefined {
    // 1. Resolve `on` target in parent space (or identity when omitted).
    let onFrame: IAutoMovieTransform = identity();
    if (placeSpec.on !== undefined) {
      const resolvedOn = resolveTargetInContext(
        ctx,
        placeSpec.on,
        "support",
        [...at, "place", "on"],
        deps,
        reportErrors,
      );
      if (!resolvedOn) return undefined;
      onFrame = resolvedOn;
    }

    // 2. Validate and build `offset * turn`.
    let translation: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    if (placeSpec.offset !== undefined) {
      const { x, y, z } = placeSpec.offset;
      if (!isFiniteNumber(x) || !isFiniteNumber(y) || !isFiniteNumber(z)) {
        if (reportErrors) {
          tell("range", [...at, "place", "offset"], `Expected finite offset coordinates on child "${child.name}".`, child.name);
        }
        return undefined;
      }
      translation = { x, y, z };
    }
    let rotation = { x: 0, y: 0, z: 0, w: 1 };
    if (placeSpec.turn !== undefined) {
      const { x, y, z, w } = placeSpec.turn;
      const norm: number = hypotBinary64(x, y, z, w);
      const off: number = Math.abs(norm - 1);
      if (!(norm > 0) || norm === Infinity || off > UNIT_TOLERANCE) {
        if (reportErrors) {
          tell("range", [...at, "place", "turn"], `Expected a unit quaternion on child "${child.name}" place.turn.`, norm);
        }
        return undefined;
      }
      const scaleQ: number = off <= weldDistance(1) ? 1 : 1 / norm;
      rotation = { x: x * scaleQ, y: y * scaleQ, z: z * scaleQ, w: w * scaleQ };
    }
    const offsetFrame: IAutoMovieTransform = of(translation, rotation);

    // 3. Resolve `by` on the child space itself (in the child's OWN local frame, parent-free,
    // while carrying the exact occurrence path and source path for path-dependent assemblers).
    let byFrame: IAutoMovieTransform = identity();
    if (placeSpec.by !== undefined) {
      if (active.has(child.space)) {
        if (reportErrors) {
          tell("cycle", [...at, "place", "by"], `The space "${child.space.id}" contains itself.`, child.space.id);
        }
        return undefined;
      }
      const childOccurrencePath: readonly string[] = [...ctx.spacePath, child.name];
      const childSourcePath: Path = [...at, "space"];
      const resolvedBy = resolveExternalOnSpace(
        child.space,
        childOccurrencePath,
        childSourcePath,
        placeSpec.by,
        "base",
        [...at, "place", "by"],
        deps,
        reportErrors,
      );
      if (!resolvedBy) return undefined;
      byFrame = resolvedBy;
    }

    // 4. Product of frames: on * offset * turn * inverse(by).
    return compose(compose(onFrame, offsetFrame), invertFrame(byFrame));
  }

  function resolvePlaceAgainst(
    ctx: ILocalSpaceContext,
    memberSpace: IAutoMoviePartSpace,
    memberOccurrencePath: readonly string[],
    memberSourcePath: Path,
    label: string,
    placeSpec: IAutoMovieEnvironmentPlace,
    at: Path,
    deps: Set<string>,
    reportErrors: boolean,
    prevMember?: {
      readonly local: IAutoMovieTransform;
      readonly space: IAutoMoviePartSpace;
      readonly occurrencePath: readonly string[];
      readonly sourcePath: Path;
    },
  ): IAutoMovieTransform | undefined {
    let onFrame: IAutoMovieTransform = identity();
    if (placeSpec.on !== undefined) {
      if (placeSpec.on[0] === "$prev") {
        if (!prevMember) {
          if (reportErrors) {
            tell("reference", [...at, "on"], `Repeated member "${label}" references "$prev" without a preceding member.`, "$prev");
          }
          return undefined;
        }
        const tail = placeSpec.on.slice(1);
        if (tail.length === 0) {
          onFrame = prevMember.local;
        } else {
          const sub = resolveExternalOnSpace(
            prevMember.space,
            prevMember.occurrencePath,
            prevMember.sourcePath,
            [tail[0]!, ...tail.slice(1)],
            "support",
            [...at, "on"],
            deps,
            reportErrors,
          );
          if (!sub) return undefined;
          onFrame = compose(prevMember.local, sub);
        }
      } else {
        const resolvedOn = resolveTargetInContext(
          ctx,
          placeSpec.on,
          "support",
          [...at, "on"],
          deps,
          reportErrors,
        );
        if (!resolvedOn) return undefined;
        onFrame = resolvedOn;
      }
    }

    let translation: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    if (placeSpec.offset !== undefined) {
      const { x, y, z } = placeSpec.offset;
      if (!isFiniteNumber(x) || !isFiniteNumber(y) || !isFiniteNumber(z)) {
        if (reportErrors) {
          tell("range", [...at, "offset"], `Expected finite offset coordinates on "${label}".`, label);
        }
        return undefined;
      }
      translation = { x, y, z };
    }
    let rotation = { x: 0, y: 0, z: 0, w: 1 };
    if (placeSpec.turn !== undefined) {
      const { x, y, z, w } = placeSpec.turn;
      const norm: number = hypotBinary64(x, y, z, w);
      const off: number = Math.abs(norm - 1);
      if (!(norm > 0) || norm === Infinity || off > UNIT_TOLERANCE) {
        if (reportErrors) {
          tell("range", [...at, "turn"], `Expected a unit quaternion on "${label}" turn.`, norm);
        }
        return undefined;
      }
      const scaleQ: number = off <= weldDistance(1) ? 1 : 1 / norm;
      rotation = { x: x * scaleQ, y: y * scaleQ, z: z * scaleQ, w: w * scaleQ };
    }
    const offsetFrame: IAutoMovieTransform = of(translation, rotation);

    let byFrame: IAutoMovieTransform = identity();
    if (placeSpec.by !== undefined) {
      if (active.has(memberSpace)) {
        if (reportErrors) {
          tell("cycle", [...at, "by"], `The space "${memberSpace.id}" contains itself.`, memberSpace.id);
        }
        return undefined;
      }
      const resolvedBy = resolveExternalOnSpace(
        memberSpace,
        memberOccurrencePath,
        memberSourcePath,
        placeSpec.by,
        "base",
        [...at, "by"],
        deps,
        reportErrors,
      );
      if (!resolvedBy) return undefined;
      byFrame = resolvedBy;
    }

    return compose(compose(onFrame, offsetFrame), invertFrame(byFrame));
  }

  function resolveRepeatedChild(
    ctx: ILocalSpaceContext,
    child: IAutoMoviePartSpace.IChildRepeated,
    index: number,
    reportErrors: boolean,
  ): ReadonlyMap<string, IResolvedRepeatedMember> | undefined {
    const name: string = child.name;
    const existingState = ctx.childState.get(name);
    if (existingState === "resolved") return ctx.childRepeated.get(name);
    if (existingState === "failed") return undefined;

    const visitKey = `child:${name}`;
    if (existingState === "visiting") {
      reportCycle(ctx, visitKey, reportErrors);
      throw new CycleAbort(visitKey);
    }

    const at: Path = [...ctx.source, "children", index];
    const repeatAt: Path = [...at, "repeat"];
    const repeat = child.repeat;
    if (boundSpace.failedPrefixes.has(JSON.stringify([...at, "scale"]))) {
      ctx.childState.set(name, "failed");
      return undefined;
    }

    ctx.childState.set(name, "visiting");
    ctx.visiting.push(visitKey);
    const deps = new Set<string>();
    try {
      if (
        boundSpace.failedPrefixes.has(JSON.stringify([...repeatAt, "count"])) ||
        boundSpace.failedPrefixes.has(JSON.stringify([...repeatAt, "span"])) ||
        boundSpace.failedPrefixes.has(JSON.stringify([...repeatAt, "relation"]))
      ) {
        ctx.childState.set(name, "failed");
        return undefined;
      }

      const expanded = expandPartSpaceRepeat(repeat, repeatAt);
      if (reportErrors && expanded.errors.length > 0) {
        issues.errors.push(...expanded.errors);
      }
      const keys: readonly string[] = expanded.keys;
      const members = new Map<string, IResolvedRepeatedMember>();
      if (keys.length === 0) {
        ctx.childState.set(name, "resolved");
        ctx.childRepeated.set(name, members);
        return members;
      }

      const relation = repeat.relation as IAutoMoviePartSpace.IChildRepeatRelation;
      const memberSpaceFor = (key: string): { readonly space: IAutoMoviePartSpace; readonly source: Path } => {
        const ov = repeat.byKey && Object.hasOwn(repeat.byKey, key) ? repeat.byKey[key] : undefined;
        return ov?.space
          ? { space: ov.space, source: [...repeatAt, "byKey", key, "space"] }
          : { space: child.space, source: [...at, "space"] };
      };

      if (relation.type === "ring") {
        const radius: number = relation.radius;
        if (!(radius > 0 && radius < Infinity)) {
          if (reportErrors) {
            tell("range", [...repeatAt, "relation", "radius"], "A ring repetition requires a positive finite radius.", radius);
          }
          ctx.childState.set(name, "failed");
          return undefined;
        }
        const cx: number = relation.center?.x ?? 0;
        const cy: number = relation.center?.y ?? 0;
        const cz: number = relation.center?.z ?? 0;
        const axis: "x" | "y" | "z" = relation.axis ?? "y";
        let stepRad: number;
        if (relation.stepAngle !== undefined) {
          if (!isFiniteNumber(relation.stepAngle) || relation.stepAngle === 0) {
            if (reportErrors) {
              tell("range", [...repeatAt, "relation", "stepAngle"], "A ring step angle must be finite and nonzero.", relation.stepAngle);
            }
            ctx.childState.set(name, "failed");
            return undefined;
          }
          stepRad = (relation.stepAngle * Math.PI) / 180;
        } else if (relation.chord !== undefined) {
          if (!(relation.chord > 0 && relation.chord <= 2 * radius)) {
            if (reportErrors) {
              tell(
                "range",
                [...repeatAt, "relation", "chord"],
                `Ring chord ${relation.chord} m must lie in (0, ${2 * radius}] m.`,
                relation.chord,
              );
            }
            ctx.childState.set(name, "failed");
            return undefined;
          }
          stepRad = 2 * asinBinary64(Math.min(1, relation.chord / (2 * radius)));
        } else {
          stepRad = (2 * Math.PI) / keys.length;
        }

        const axisVec: IAutoMovieVector3 =
          axis === "x" ? { x: 1, y: 0, z: 0 }
            : axis === "z" ? { x: 0, y: 0, z: 1 }
              : { x: 0, y: 1, z: 0 };
        const turnAxis = prepareAxisAngle(axisVec);
        const pointAt = (theta: number): IAutoMovieVector3 => {
          const c: number = cosBinary64(theta);
          const s: number = sinBinary64(theta);
          if (axis === "x") return { x: cx, y: cy + radius * c, z: cz + radius * s };
          if (axis === "z") return { x: cx + radius * c, y: cy + radius * s, z: cz };
          return { x: cx + radius * c, y: cy, z: cz + radius * s };
        };
        const turnAt = (theta: number) => {
          const deg: number = (theta * 180) / Math.PI;
          return turnAxis(axis === "y" ? -deg : deg);
        };

        for (let idx: number = 0; idx < keys.length; ++idx) {
          const key: string = keys[idx]!;
          const theta: number = idx * stepRad;
          const local: IAutoMovieTransform = of(pointAt(theta), turnAt(theta));
          const target = memberSpaceFor(key);
          members.set(key, { key, local, space: target.space, source: target.source });
        }

        if (relation.closed !== false) {
          const p0 = pointAt(0);
          const pEnd = pointAt(keys.length * stepRad);
          const dx: number = pEnd.x - p0.x;
          const dy: number = pEnd.y - p0.y;
          const dz: number = pEnd.z - p0.z;
          const gap: number = hypotBinary64(hypotBinary64(dx, dy), dz);
          if (gap > weldDistance(radius) && reportErrors) {
            tell(
              "range",
              [...repeatAt, "relation"],
              `Ring "${name}" does not close: gap of ${Number(gap.toFixed(6))} m between last member "${keys[keys.length - 1]}" and first member "${keys[0]}".`,
              gap,
            );
          }
        }
      } else if (relation.type === "grid") {
        const columns: number = relation.columns;
        if (!Number.isSafeInteger(columns) || columns < 1) {
          if (reportErrors) {
            tell("range", [...repeatAt, "relation", "columns"], "A grid repetition requires a positive whole column count.", columns);
          }
          ctx.childState.set(name, "failed");
          return undefined;
        }
        if (!isFiniteNumber(relation.stepX) || !isFiniteNumber(relation.stepZ)) {
          if (reportErrors) {
            tell("range", [...repeatAt, "relation"], "Grid step sizes must be finite.", null);
          }
          ctx.childState.set(name, "failed");
          return undefined;
        }
        const ox: number = relation.origin?.x ?? 0;
        const oy: number = relation.origin?.y ?? 0;
        const oz: number = relation.origin?.z ?? 0;
        const unitQ = { x: 0, y: 0, z: 0, w: 1 } as const;
        for (let idx: number = 0; idx < keys.length; ++idx) {
          const key: string = keys[idx]!;
          const col: number = idx % columns;
          const rowIdx: number = Math.floor(idx / columns);
          const local: IAutoMovieTransform = of(
            { x: ox + col * relation.stepX, y: oy, z: oz + rowIdx * relation.stepZ },
            unitQ,
          );
          const target = memberSpaceFor(key);
          members.set(key, { key, local, space: target.space, source: target.source });
        }
      } else if (relation.type === "path") {
        const course = carrierCourse({ way: relation.path, level: relation.level });
        if (!course || course.length === null || !(course.length > 0 && course.length < Infinity)) {
          if (reportErrors) {
            tell("range", [...repeatAt, "relation", "path"], "A path repetition requires a finite path of positive length.", name);
          }
          ctx.childState.set(name, "failed");
          return undefined;
        }
        const totalLength: number = course.length;
        const eps: number = weldDistance(totalLength);
        const explicitSpacing: number | undefined = relation.spacing;
        if (explicitSpacing !== undefined && !(explicitSpacing > 0 && explicitSpacing < Infinity)) {
          if (reportErrors) {
            tell("range", [...repeatAt, "relation", "spacing"], "Path repetition spacing must be finite and positive.", explicitSpacing);
          }
          ctx.childState.set(name, "failed");
          return undefined;
        }
        let reportedOverflow = false;
        for (let idx: number = 0; idx < keys.length; ++idx) {
          const key: string = keys[idx]!;
          const dist: number = explicitSpacing !== undefined
            ? idx * explicitSpacing
            : keys.length > 1
              ? (idx * totalLength) / (course.closed ? keys.length : keys.length - 1)
              : 0;
          if (course.closed && idx > 0 && Math.abs(dist - totalLength) <= eps && !reportedOverflow) {
            reportedOverflow = true;
            tell("range", [...repeatAt, "relation", "spacing"],
              `Member "${key}" coincides with "${keys[0]}" at the closed path seam.`, dist);
          }
          if (dist > totalLength + eps && !reportedOverflow) {
            reportedOverflow = true;
            if (reportErrors) {
              tell(
                "range",
                [...repeatAt, "relation", "spacing"],
                `Path repetition "${name}" exceeds path length ${Number(totalLength.toFixed(6))} m starting at member "${key}".`,
                dist - totalLength,
              );
            }
          }
          const rigid = course.car(Math.min(dist, totalLength));
          const local: IAutoMovieTransform = of(rigid.position, rigid.rotation);
          const target = memberSpaceFor(key);
          members.set(key, { key, local, space: target.space, source: target.source });
        }
      } else {
        // relation.type === "chain": sequential placement where each member follows the previous surviving member.
        const aimResolver = makeResolveAim(ctx, deps);
        const isPlace = (
          spec: IAutoMoviePartDeclaredFrame | IAutoMovieEnvironmentPlace,
        ): spec is IAutoMovieEnvironmentPlace =>
          !("xyz" in spec || "xyzw" in spec || "forward" in spec || "euler" in spec);

        for (let idx: number = 0; idx < keys.length; ++idx) {
          const key: string = keys[idx]!;
          const target = memberSpaceFor(key);
          const memberOccPath: readonly string[] = [...ctx.spacePath, name, key];
          let local: IAutoMovieTransform | undefined;
          if (idx === 0) {
            const firstSpec = relation.first;
            if (firstSpec === undefined) {
              local = identity();
            } else if (isPlace(firstSpec)) {
              local = resolvePlaceAgainst(
                ctx,
                target.space,
                memberOccPath,
                target.source,
                `${name}/${key}`,
                firstSpec,
                [...repeatAt, "relation", "first"],
                deps,
                reportErrors,
              );
            } else {
              local = reportErrors
                ? framed(firstSpec, [...repeatAt, "relation"], key, aimResolver)
                : tryFramedSilent(firstSpec, key, aimResolver);
            }
          } else {
            const prev = members.get(keys[idx - 1]!)!;
            const prevOccPath: readonly string[] = [...ctx.spacePath, name, prev.key];
            const stepSpec = relation.step;
            if (isPlace(stepSpec)) {
              local = resolvePlaceAgainst(
                ctx,
                target.space,
                memberOccPath,
                target.source,
                `${name}/${key}`,
                stepSpec,
                [...repeatAt, "relation", "step"],
                deps,
                reportErrors,
                {
                  local: prev.local,
                  space: prev.space,
                  occurrencePath: prevOccPath,
                  sourcePath: prev.source,
                },
              );
            } else {
              const delta = framed(stepSpec, [...repeatAt, "relation"], key, relativeAim(ctx, prev.local, deps));
              if (delta) local = compose(prev.local, delta);
            }
          }
          if (!local) {
            if (idx + 1 < keys.length)
              tell("reference", [...repeatAt, "relation", "step"],
                `Members "${keys[idx + 1]}" through "${keys[keys.length - 1]}" depend on missing predecessor "${key}".`, key);
            break;
          }
          members.set(key, { key, local, space: target.space, source: target.source });
        }
      }

      ctx.childState.set(name, "resolved");
      ctx.childRepeated.set(name, members);
      return members;
    } catch (err) {
      if (err instanceof CycleAbort) {
        ctx.childState.set(name, "failed");
        if (ctx.cycleMembers.has(visitKey)) return undefined;
        throw err;
      }
      throw err;
    } finally {
      ctx.visiting.pop();
    }
  }

  function reportCycle(
    ctx: ILocalSpaceContext,
    targetKey: string,
    reportErrors: boolean,
  ): void {
    const startIdx = ctx.visiting.indexOf(targetKey);
    if (startIdx < 0) return;
    const members = ctx.visiting.slice(startIdx);
    for (const member of members) ctx.cycleMembers.add(member);
    if (!reportErrors) return;
    const names = members.map((m) => m.slice(m.indexOf(":") + 1));
    const first = members[0]!;
    const firstName = names[0]!;
    const isChild = first.startsWith("child:");
    const firstIndex = isChild
      ? ctx.childIndexByName.get(firstName)
      : ctx.placeIndexByName.get(firstName);
    const segs: Path = firstIndex !== undefined
      ? [...ctx.source, isChild ? "children" : "places", firstIndex]
      : ctx.source;
    tell(
      "cycle",
      segs,
      `Circular placement dependency between ${[...names, firstName].join(" -> ")}.`,
      names.join(","),
    );
  }

  function makeResolveAim(
    ctx: ILocalSpaceContext,
    deps: Set<string>,
  ): (aim: IAutoMoviePartFrameAim) => IAutoMovieVector3 {
    return (aim: IAutoMoviePartFrameAim): IAutoMovieVector3 => {
      const target: string | IAutoMoviePartRef | readonly [string, ...string[]] = aim.to;
      if (typeof target === "string") {
        // Plain string: own space port first, then single-segment target in this space.
        const spacePorts = ctx.space.ports;
        if (spacePorts && Object.hasOwn(spacePorts, target)) {
          const resolved = resolveTargetInContext(ctx, spacePorts[target]!.anchor, "aim", ctx.source, deps, false);
          if (!resolved) throw new RangeError(`Space port "${target}" anchor could not be resolved.`);
          return resolved.translation;
        }
        const resolved = resolveTargetInContext(ctx, [target], "aim", ctx.source, deps, false);
        if (!resolved) throw new RangeError(`Unknown aim target "${target}" in space "${ctx.space.id}".`);
        return resolved.translation;
      }
      if (Array.isArray(target)) {
        const tuple = target as readonly [string, ...string[]];
        const resolved = resolveTargetInContext(ctx, tuple, "aim", ctx.source, deps, false);
        if (!resolved) {
          throw new RangeError(`Unknown space aim target ${JSON.stringify(tuple)} in space "${ctx.space.id}".`);
        }
        return resolved.translation;
      }
      // IAutoMoviePartRef: `{ use, key?, name }`.
      const ref = target as IAutoMoviePartRef;
      const refPath: readonly [string, ...string[]] = ref.key !== undefined
        ? [ref.use, ref.key, ref.name]
        : [ref.use, ref.name];
      const resolved = resolveTargetInContext(ctx, refPath, "aim", ctx.source, deps, false);
      if (!resolved) {
        throw new RangeError(
          `Unknown aim target port "${ref.name}" on "${ref.use}" in space "${ctx.space.id}".`,
        );
      }
      return resolved.translation;
    };
  }

  /**
   * Resolve a path `[head, ...tail]` inside `ctx` (which represents a space in its own local frame).
   * Handles sibling children (and their ports/inner anchors), placed parts (and their ports/copies),
   * and layout entry anchors.
   */
  function resolveTargetInContext(
    ctx: ILocalSpaceContext,
    targetPath: readonly [string, ...string[]],
    role: PortRole,
    errorAt: Path,
    deps: Set<string> | undefined,
    reportErrors: boolean,
  ): IAutoMovieTransform | undefined {
    const [head, ...tail] = targetPath;

    // 1. Sibling child space?
    if (ctx.childIndexByName.has(head)) {
      deps?.add(`child:${head}`);
      const siblingIndex = ctx.childIndexByName.get(head)!;
      const sibling = ctx.space.children![siblingIndex]!;
      if ("repeat" in sibling && sibling.repeat !== undefined) {
        // An aim may suppress its own lookup error. The declaration it first
        // resolves must still publish its findings before the result is cached.
        const members = resolveRepeatedChild(ctx, sibling, siblingIndex, true);
        if (!members) return undefined;
        if (tail.length === 0) {
          if (reportErrors) {
            tell("reference", errorAt, `Repeated child "${head}" requires a member key segment.`, head);
          }
          return undefined;
        }
        const memberKey = tail[0]!;
        const member = members.get(memberKey);
        if (!member) {
          if (reportErrors) {
            tell("reference", errorAt, `Repeated child "${head}" has no member "${memberKey}".`, memberKey);
          }
          return undefined;
        }
        if (tail.length === 1) return member.local;
        const sub = resolveExternalOnSpace(
          member.space,
          [...ctx.spacePath, sibling.name, memberKey],
          member.source,
          [tail[1]!, ...tail.slice(2)],
          role,
          errorAt,
          deps,
          reportErrors,
        );
        if (!sub) return undefined;
        return compose(member.local, sub);
      }
      const siblingLocal = resolveChildLocal(ctx, head, true);
      if (!siblingLocal) return undefined;
      if (tail.length === 0) return siblingLocal;
      const siblingOccurrencePath: readonly string[] = [...ctx.spacePath, sibling.name];
      const siblingSourcePath: Path = [...ctx.source, "children", siblingIndex, "space"];
      const sub = resolveExternalOnSpace(
        sibling.space,
        siblingOccurrencePath,
        siblingSourcePath,
        [tail[0]!, ...tail.slice(1)],
        role,
        errorAt,
        deps,
        reportErrors,
      );
      if (!sub) return undefined;
      return compose(siblingLocal, sub);
    }

    // 2. Placed part in this space?
    if (ctx.placeIndexByName.has(head)) {
      deps?.add(`place:${head}`);
      deps?.add("$assembler");
      const partLocal = resolvePlaceLocal(ctx, head, true);
      if (!partLocal) return undefined;
      if (tail.length === 0) return partLocal;
      const placeEntry = ctx.space.places[ctx.placeIndexByName.get(head)!]!;
      return resolvePlacedPartPort(ctx, placeEntry, partLocal, tail, role, errorAt, reportErrors);
    }

    // 3. Layout entry anchor in this space?
    if (ctx.space.layout) {
      deps?.add("$layout");
      const anchors = getLayoutAnchors(ctx.space);
      const found = pathValue(anchors.tree, targetPath);
      if (found) return found;
      if (reportErrors) {
        const entryAnchors = anchors.byEntry.get(head);
        const hint = entryAnchors?.length
          ? ` Available anchors on "${head}": ${entryAnchors.join(", ")}.`
          : "";
        tell("reference", errorAt, `Unknown anchor ${JSON.stringify(targetPath)} in space "${ctx.space.id}".${hint}`, targetPath.join("/"));
      }
      return undefined;
    }

    if (reportErrors) {
      const available: string[] = [
        ...ctx.childIndexByName.keys(),
        ...ctx.placeIndexByName.keys(),
      ];
      const hint = available.length ? ` Available targets: ${available.join(", ")}.` : "";
      tell("reference", errorAt, `Unknown target ${JSON.stringify(targetPath)} in space "${ctx.space.id}".${hint}`, targetPath.join("/"));
    }
    return undefined;
  }

  /**
   * Resolve a port or inner anchor path on `targetSpace` from the outside (parent or sibling).
   * If `targetSpace` exports `ports`, only declared ports are exposed (with role validation and
   * available-port diagnostics). If `targetSpace` declares no `ports`, inner anchor paths continue
   * to resolve.
   */
  function resolveExternalOnSpace(
    targetSpace: IAutoMoviePartSpace,
    occurrencePath: readonly string[],
    sourcePath: Path,
    relPath: readonly [string, ...string[]],
    role: PortRole,
    errorAt: Path,
    callerDeps: Set<string> | undefined,
    reportErrors: boolean,
  ): IAutoMovieTransform | undefined {
    const ports = targetSpace.ports;
    const portNames = ports ? Object.keys(ports) : [];
    const subDeps = callerDeps ? new Set<string>() : undefined;
    const propagateDeps = (): void => {
      if (!callerDeps || !subDeps) return;
      if (subDeps.has("$assembler")) callerDeps.add("$assembler");
      for (const d of subDeps) {
        if (d.startsWith("place:")) callerDeps.add("$assembler");
      }
    };
    if (portNames.length > 0) {
      const portName = relPath.length === 1 ? relPath[0] : undefined;
      if (portName === undefined || !Object.hasOwn(ports!, portName)) {
        if (reportErrors) {
          tell(
            "reference",
            errorAt,
            `Space "${targetSpace.id}" has no port "${relPath.join("/")}". Available ports: ${portNames.join(", ")}.`,
            relPath.join("/"),
          );
        }
        return undefined;
      }
      const port = ports![portName]!;
      if (!acceptsRole(port.accepts, role)) {
        if (reportErrors) {
          tell(
            "conflict",
            errorAt,
            `Port "${portName}" on space "${targetSpace.id}" accepts "${port.accepts}" and cannot be used for "${role === "support" ? "on" : "by"}".`,
            portName,
          );
        }
        return undefined;
      }
      // Resolve the port's internal anchor inside `targetSpace`'s own local frame (parent-free),
      // using this occurrence's path and source path so path-dependent assemblers see exact paths.
      const innerCtx = getOccurrenceScope(targetSpace, occurrencePath, sourcePath);
      const resolved = resolveTargetInContext(innerCtx, port.anchor, "internal", errorAt, subDeps, reportErrors);
      propagateDeps();
      return resolved;
    }

    // Portless child space: inner paths continue to resolve.
    const innerCtx = getOccurrenceScope(targetSpace, occurrencePath, sourcePath);
    const resolved = resolveTargetInContext(innerCtx, relPath, role, errorAt, subDeps, reportErrors);
    propagateDeps();
    return resolved;
  }

  function getOccurrenceScope(
    targetSpace: IAutoMoviePartSpace,
    occurrencePath: readonly string[],
    sourcePath: Path,
  ): ILocalSpaceContext {
    const scopeKey: string = JSON.stringify(occurrencePath);
    let scope = occurrenceScopes.get(scopeKey);
    if (!scope || scope.space !== targetSpace) {
      scope = createContext(targetSpace, occurrencePath, sourcePath, undefined, false);
      occurrenceScopes.set(scopeKey, scope);
    }
    return scope;
  }

  function relativeAim(ctx: ILocalSpaceContext, frame: IAutoMovieTransform, deps: Set<string>) {
    const resolve = makeResolveAim(ctx, deps);
    let local: ReturnType<typeof preparePoint> | undefined;
    return (aim: IAutoMoviePartFrameAim): IAutoMovieVector3 => {
      if (!local) {
        const { translation: position, rotation } = invertFrame(frame);
        local = preparePoint({ position, rotation });
      }
      return local(resolve(aim));
    };
  }

  /** A copy has the same frame whether another placement asks first or the draw does. */
  function copyFrameOf(
    ctx: ILocalSpaceContext, entry: IAutoMoviePartPlacement, parent: IAutoMovieTransform, index: number,
  ): IPlacedCopy | undefined {
    let frames = ctx.copyFrames.get(entry.name);
    if (!frames) ctx.copyFrames.set(entry.name, (frames = new Map()));
    if (frames.has(index)) return frames.get(index) ?? undefined;
    const copy = entry.use.copies![index]!;
    if (!copy.frame) return undefined;
    const at = [...ctx.source, "places", ctx.placeIndexByName.get(entry.name)!, "use", "copies", index];
    frames.set(index, null);
    const offset = framed(copy.frame as IAutoMoviePartDeclaredFrame, at, copy.key, relativeAim(ctx, parent, new Set()));
    if (!offset) return undefined;
    const placed: IPlacedCopy = { frame: compose(parent, offset) };
    frames.set(index, placed);
    return placed;
  }

  /** Bind one copy at its actual occurrence path, including any supplier findings. */
  function placedCopy(
    placed: IPlacedCopy,
    use: IAutoMoviePartUse,
    index: number,
    path: readonly string[],
    at: Path,
    spacePath: readonly string[],
  ): IAutoMovieGeometryPartCompiled | null {
    if (placed.compiled !== undefined) return placed.compiled;
    const root = input.resolveCopy?.([path.join("/")], path) ?? copyUseOf(use, index);
    placed.root = root;
    placed.compiled = assemble(root, path, at, spacePath).value;
    return placed.compiled;
  }

  function resolvePlacedPartPort(
    ctx: ILocalSpaceContext,
    placeEntry: IAutoMoviePartPlacement,
    partLocal: IAutoMovieTransform,
    tail: readonly string[],
    role: PortRole,
    errorAt: Path,
    reportErrors: boolean,
  ): IAutoMovieTransform | undefined {
    const { name, use } = placeEntry;
    const index = ctx.placeIndexByName.get(name)!;
    const at: Path = [...ctx.source, "places", index];
    if (use.copies === undefined) {
      if (tail.length !== 1) {
        if (reportErrors) {
          tell("reference", errorAt, `Expected a port name on placed part "${name}", got ${JSON.stringify(tail)}.`, tail.join("/"));
        }
        return undefined;
      }
      const portName = tail[0]!;
      const compiled = placedModel(ctx, placeEntry);
      if (!compiled) return undefined;
      if (!Object.hasOwn(compiled.ports, portName)) {
        if (reportErrors) {
          const available = Object.keys(compiled.ports);
          tell(
            "reference",
            errorAt,
            `Placed part "${name}" has no port "${portName}". Available ports: ${available.join(", ")}.`,
            portName,
          );
        }
        return undefined;
      }
      const port = compiled.ports[portName]!;
      if (!acceptsRole(port.accepts, role)) {
        if (reportErrors) {
          tell(
            "conflict",
            errorAt,
            `Port "${portName}" on placed part "${name}" accepts "${port.accepts}" and cannot be used for "${role === "support" ? "on" : "by"}".`,
            portName,
          );
        }
        return undefined;
      }
      return compose(partLocal, port.restFrame);
    }

    // Keyed copies: tail[0] = copyKey, optional tail[1] = portName.
    const copyKey = tail[0]!;
    let indexByKey = ctx.placeCopyMap.get(name);
    if (!indexByKey) {
      indexByKey = new Map();
      for (const [ordinal, { key }] of use.copies.entries())
        if (!indexByKey.has(key)) indexByKey.set(key, ordinal);
      ctx.placeCopyMap.set(name, indexByKey);
    }
    const copyIndex = indexByKey.get(copyKey);
    if (copyIndex === undefined) {
      if (reportErrors) {
        tell("reference", errorAt, `Placed part "${name}" has no copy "${copyKey}".`, copyKey);
      }
      return undefined;
    }
    const copy = use.copies[copyIndex]!;
    const placed = copyFrameOf(ctx, placeEntry, partLocal, copyIndex);
    if (!placed) return undefined;
    const copyFrame = placed.frame;
    if (tail.length === 1) return copyFrame;
    if (tail.length !== 2) return undefined;
    const portName = tail[1]!;
    const compiled = placedCopy(
      placed, use, copyIndex, [...ctx.spacePath, name, copy.key],
      [...at, "use", "copies", copyIndex], ctx.spacePath,
    );
    if (!compiled) return undefined;
    if (!Object.hasOwn(compiled.ports, portName)) {
      if (reportErrors) {
        const available = Object.keys(compiled.ports);
        tell(
          "reference",
          errorAt,
          `Placed part "${name}/${copyKey}" has no port "${portName}". Available ports: ${available.join(", ")}.`,
          portName,
        );
      }
      return undefined;
    }
    const port = compiled.ports[portName]!;
    if (!acceptsRole(port.accepts, role)) {
      if (reportErrors) {
        tell(
          "conflict",
          errorAt,
          `Port "${portName}" on placed part "${name}/${copyKey}" accepts "${port.accepts}".`,
          portName,
        );
      }
      return undefined;
    }
    return compose(copyFrame, port.restFrame);
  }

  function getLayoutAnchors(space: IAutoMoviePartSpace): ILayoutAnchors {
    let cached = layoutAnchorCache.get(space);
    if (cached) return cached;
    const prevCached = prevLayoutAnchors?.get(space);
    if (prevCached !== undefined) {
      layoutAnchorCache.set(space, prevCached);
      return prevCached;
    }
    const tree: IPathTree<string, IAutoMovieTransform> = { next: new Map() };
    const byEntry = new Map<string, string[]>();
    let own = owns.get(space);
    if (!own) owns.set(space, (own = prevOwns?.get(space) ?? layOwn(space)));
    const layout = own.laid?.layout;
    if (layout) {
      const standing = new Map<string, IAutoMovieEnvironmentEntry>();
      for (const entry of layout.entries) {
        const stands = holdsChoice(layout.choices ?? {}, entry.when, () => {});
        if (stands && !standing.has(entry.id)) standing.set(entry.id, entry);
      }
      const chosen = [...standing.values()];
      const state = environmentLayout(
        {
          source: {
            type: "environment",
            id: layout.id,
            entries: chosen,
            ...(layout.seed !== undefined ? { seed: layout.seed } : {}),
            ...(layout.frame !== undefined ? { frame: layout.frame } : {}),
          },
          scope: [],
          models: { next: new Map() },
          unavailable: chosen.map((e) => e.id),
        },
        () => "",
        () => {},
        true,
      );
      for (const { path, frame } of state.anchors) {
        pathNode(tree, path).value = of(frame.position, frame.rotation);
        let list = byEntry.get(path[0]);
        if (!list) byEntry.set(path[0], list = []);
        list.push(path.join("/"));
      }
    }
    cached = { tree, byEntry };
    layoutAnchorCache.set(space, cached);
    return cached;
  }

  function emitPlaces(
    ctx: ILocalSpaceContext,
    world: IAutoMovieTransform,
  ): void {
    const { space, spacePath, source } = ctx;
    const cached = routes.get(space);
    const frames = !cached && space.ways?.length
      ? new Map<string, IAutoMovieTransform>() : undefined;
    const siteFrames = !cached && space.ways?.length
      ? new Map<string, IAutoMovieTransform>() : undefined;
    for (const [i, place] of space.places.entries()) {
      if (!ctx.validPlaces.has(i)) continue;
      const { name, use } = place;
      const rawPlace = place as {
        readonly frame?: unknown;
        readonly along?: {
          readonly way: string;
          readonly rest: number;
          readonly site?: string;
        };
      };
      const along = rawPlace.along;
      const at: Path = [...source, "places", i];
      const local = resolvePlaceLocal(ctx, name, true);
      if (!local) continue;
      if (along && !space.ways?.length)
        tell("reference", [...at, "along", "way"], "No such way in this space.", along.way);
      if (along && use.copies)
        tell("conflict", [...at, "along"], "A rest distance needs one named placement.", name);
      if (use.copies === undefined) {
        if (use.course !== undefined) {
          tell(
            "unsupported",
            [...at, "use", "course"],
            "A space placement cannot declare a course; declare copies or place the course inside an assembly.",
            name,
          );
          continue;
        }
        const compiledForPut = placedModel(ctx, place);
        if (!compiledForPut) continue;
        frames?.set(name, local);
        if (along?.site !== undefined && siteFrames) {
          if (Object.hasOwn(compiledForPut.sites, along.site)) {
            siteFrames.set(name, compiledForPut.sites[along.site]!.restFrame);
          } else {
            const available = Object.keys(compiledForPut.sites);
            tell(
              "reference",
              [...at, "along", "site"],
              `Placed part "${name}" has no site "${along.site}". Available sites: ${available.join(", ")}.`,
              along.site,
            );
          }
        }
        const path = [...spacePath, name];
        const key = claim(path, at, "name");
        if (key !== undefined) put(use, path, key, local, compiledForPut, use);
        continue;
      }
      if (use.course !== undefined) {
        tell("conflict", [...at, "use", "course"], "A placed use cannot declare both copies and a course.", name);
        continue;
      }
      for (const [j, copy] of use.copies.entries()) {
        const field = [...at, "use", "copies", j];
        if (!copy.key) {
          tell("range", [...field, "key"], "A placement copy needs a non-empty key.", copy.key);
          continue;
        }
        if (!copy.frame) {
          tell("missing", [...field, "frame"], "A placement copy has no join and needs its own frame.", copy.key);
          continue;
        }
        const placed = copyFrameOf(ctx, place, local, j);
        if (!placed) continue;
        const path = [...spacePath, name, copy.key];
        const key = claim(path, field, "key");
        if (key === undefined) continue;
        const compiled = placedCopy(placed, use, j, path, field, spacePath);
        if (compiled) put(use, path, key, placed.frame, compiled, placed.root!);
      }
    }

    const own = cached ?? (frames && resolvePartWays(space, frames, siteFrames, wayCourses.get(space)));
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

    // The receiving use defines the slot axes. A supplier can replace the filling
    // (and its scale) without restating any slot dimensions on the new root.
    function put(
      use: IAutoMoviePartUse,
      path: readonly string[],
      key: string,
      local: IAutoMovieTransform,
      compiled: IAutoMovieGeometryPartCompiled,
      root: IAutoMoviePartUse,
    ): void {
      const worldFrame = compose(world, local);
      const replaced = stand(compiled, path, worldFrame, key);
      const effectiveScale = effectiveScaleOf(input.scaleOf?.(path) ?? root.scale);
      occurrences.push({
        path,
        spacePath,
        worldFrame,
        ...(spacePath.length > 0 && use.slot?.demand?.maxSize !== undefined
          ? { localRotation: local.rotation }
          : {}),
        partFrame: transformToPartFrame(worldFrame),
        compiled,
        ...(effectiveScale !== undefined && { scale: effectiveScale }),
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
    if (!own) owns.set(space, (own = prevOwns?.get(space) ?? layOwn(space)));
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
      const assembled = assemble(opening.use, path, [...at, "use"], spacePath);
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
      const effectiveScale = effectiveScaleOf(input.scaleOf?.(path) ?? opening.use.scale);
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
        ...(effectiveScale !== undefined && { scale: effectiveScale }),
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

  // A target can be read before its space is visited. Follow the bound
  // declarations, keeping a literal key only where that member has its own
  // space. A null member denotes a template, even under another template.
  function bindingKey(path: readonly string[]): string {
    const known = scopeKeys.get(path);
    if (known !== undefined) return known;
    let space = boundSpace.space;
    const keys: (string | null)[] = [];
    for (let i = 0; i < path.length; ++i) {
      let names = childrenByName.get(space);
      if (!names) {
        names = new Map();
        for (const child of space.children ?? [])
          if (!names.has(child.name)) names.set(child.name, child);
        childrenByName.set(space, names);
      }
      const name = path[i]!;
      const child = names.get(name);
      if (!child) return JSON.stringify(path);
      keys.push(name);
      space = child.space;
      if ("repeat" in child && child.repeat) {
        const key = path[++i]!;
        const { byKey } = child.repeat;
        const own = byKey && Object.hasOwn(byKey, key) ? byKey[key]?.space : undefined;
        keys.push(own ? key : null);
        if (own) space = own;
      }
    }
    const result = JSON.stringify(keys);
    scopeKeys.set(path, result);
    return result;
  }

  function assemble(
    root: IAutoMoviePartUse,
    path: readonly string[],
    at: Path,
    ownerSpacePath?: readonly string[],
  ): {
    readonly value: IAutoMovieGeometryPartCompiled | null;
    readonly source: IAutoMovieGeometryPartCompiled | null;
  } {
    const { resolve, resolveCompiled, resolveCopy, formsOf, detail } = input;
    const scopeVars = ownerSpacePath !== undefined && boundSpace.scopes.size
      ? boundSpace.scopes.get(bindingKey(ownerSpacePath))
      : undefined;
    let scopeEntry = scopeVars !== undefined ? scopeBindingCache.get(scopeVars) : undefined;
    if (scopeVars !== undefined && scopeEntry === undefined) {
      const hasValues: boolean = Object.keys(scopeVars.values).length > 0;
      scopeEntry = hasValues
        ? {
            // Preserve signed zero and open bounds. String tokens occur only in
            // the numeric dictionary, separately from authored unit strings.
            key: JSON.stringify([Object.entries(scopeVars.values).map(([name, value]) =>
              [name, Object.is(value, -0) ? "-0" : String(value)]), scopeVars.units]),
            bindings: { ...input.bindings, ...scopeVars.values },
            units: { ...input.units, ...scopeVars.units },
          }
        : {
            key: "",
            bindings: input.bindings,
            units: input.units,
          };
      scopeBindingCache.set(scopeVars, scopeEntry);
    }
    const bindings = scopeEntry ? scopeEntry.bindings : input.bindings;
    const units = scopeEntry ? scopeEntry.units : input.units;
    const id = path.join("/");
    const from = (finding: Finding): Finding => finding.via?.length
      ? { ...finding, via: [{ segments: at }, ...finding.via] }
      : { ...finding, segments: [...at, ...finding.segments] };
    const supplied = input.assembleUse?.(root, path);
    if (supplied) {
      if (!supplied.success) issues.errors.push(...supplied.errors.map(from));
      if (supplied.warnings) issues.warnings.push(...supplied.warnings.map(from));
      return { value: supplied.value, source: null };
    }
    const scopeCacheKey: string = scopeEntry ? scopeEntry.key : "";
    const recordAssembly = (entry: ICachedAssembly): void => {
      let bucket = assemblies.get(root);
      if (!bucket) assemblies.set(root, (bucket = new Map()));
      bucket.set(scopeCacheKey, entry);
    };
    const wantsOmit: boolean = input.mass === "omit";
    const cached =
      assemblies.get(root)?.get(scopeCacheKey) ??
      prevAssemblies?.get(root)?.get(scopeCacheKey);
    if (cached) {
      let selected: ReturnType<typeof assemblePartModel> | undefined;
      let nextEntry: ICachedAssembly = cached;
      if (wantsOmit) {
        selected = cached.omitted;
      } else if (cached.full) {
        selected = cached.full;
      } else if (cached.omitted) {
        selected = cached.omitted.success
          ? { ...cached.omitted, value: finishPartMass(cached.omitted.value, "full") }
          : {
              ...cached.omitted,
              value: cached.omitted.value ? finishPartMass(cached.omitted.value, "full") : null,
            };
        nextEntry = { id: cached.id, omitted: cached.omitted, full: selected };
      }
      if (selected) {
        recordAssembly(nextEntry);
        const rebased = rebaseCachedResult(selected, nextEntry.id, id);
        if (rebased) {
          if (!rebased.success) issues.errors.push(...rebased.errors.map(from));
          if (rebased.warnings) issues.warnings.push(...rebased.warnings.map(from));
          return {
            value: rebased.value,
            source: selected.value,
          };
        }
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
    if (!pathDependent) {
      const merged: ICachedAssembly =
        cached && cached.id === id
          ? {
              id,
              omitted: wantsOmit ? result : cached.omitted,
              full: wantsOmit ? cached.full : result,
            }
          : wantsOmit
            ? { id, omitted: result }
            : { id, full: result };
      recordAssembly(merged);
    }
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
    resolveAim?: (aim: IAutoMoviePartFrameAim) => IAutoMovieVector3,
  ): IAutoMovieTransform | undefined {
    return issues.attempt("model.space", [...at, "frame"], () =>
      partFrameToTransform(frame, name, resolveAim),
    );
  }

  function tryFramedSilent(
    frame: Parameters<typeof partFrameToTransform>[0],
    name: string,
    resolveAim?: (aim: IAutoMoviePartFrameAim) => IAutoMovieVector3,
  ): IAutoMovieTransform | undefined {
    try {
      return partFrameToTransform(frame, name, resolveAim);
    } catch (error) {
      if (error instanceof CycleAbort) throw error;
      return undefined;
    }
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

function acceptsRole(accepts: "base" | "support" | "both", role: PortRole): boolean {
  if (role === "aim" || role === "internal") return true;
  if (role === "support") return accepts === "support" || accepts === "both";
  return accepts === "base" || accepts === "both";
}

function isFiniteNumber(value: number): boolean {
  return Math.abs(value) < Infinity;
}

function effectiveScaleOf(value: number | undefined): number | undefined {
  return value !== undefined && value > 0 && value < Infinity && value !== 1
    ? value
    : undefined;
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
    let outer: IAutoMovieVector2[];
    if ("type" in cut) {
      const { width, height, sill = 0 } = cut;
      for (const field of ["width", "height"] as const) {
        const dimension = cut[field];
        if (typeof dimension === "number" && dimension <= 0)
          faults.push({
            kind: "range",
            segments: ["openings", i, "cut", field],
            reason: `The opening's ${field} must be positive in metres.`,
            value: dimension,
          });
      }
      // A failed binding has already reported its expression.
      if (typeof width !== "number" || typeof height !== "number" || typeof sill !== "number" ||
          width <= 0 || height <= 0)
        continue;
      const half: number = width / 2;
      const top: number = sill + height;
      // The sum can overflow or round back to the sill before ring validation.
      if (top === Infinity || top === sill) {
        faults.push({
          kind: "range",
          segments: ["openings", i, "cut", "height"],
          reason: "The top of the opening must be representable above its sill.",
          value: height,
        });
        continue;
      }
      outer = [{ x: -half, y: sill }, { x: half, y: sill }, { x: half, y: top }, { x: -half, y: top }];
    } else {
      const rawCut = cut as readonly (readonly [number, number])[];
      outer = rawCut.map(([x, y]) => ({ x, y }));
    }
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
    let layout = space.layout as IAutoMovieEnvironmentDeclaration;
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
