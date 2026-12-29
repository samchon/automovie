import type {
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieErrorBase,
  IAutoMovieResult,
  IAutoMovieRouteManner,
  IAutoMovieRoutePlan,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { weldDistance } from "../mesh-topology/weldDistance";
import { createIndexMinHeap } from "../priority-queue/createIndexMinHeap";
import { prepareSeparationCore } from "../shape-separation/prepareSeparationCore";

/**
 * Route a body through an environment route graph by physical support and manner limits.
 *
 * Outgoing links are partitioned by required support before search so a body that only
 * walks never opens any link without floor support.
 */
export function planLinkRoute(
  props: planLinkRoute.IProps,
): IAutoMovieResult<planLinkRoute.IRoute, planLinkRoute.IError, planLinkRoute.IRoute | null> {
  const { graph, from, to, body, resolveSite, fluidDepth, onLinkOpened } = props;
  const dims: IBodyDimensions = measureBody(body);
  const eps: number = weldDistance(1 + dims.width + dims.height);

  const portalIndex = new Map<string, number>();
  const spacePortals = new Map<string, number[]>();
  for (let i: number = 0; i < graph.portals.length; ++i) {
    const portal = graph.portals[i]!;
    portalIndex.set(portal.id, i);
    let bucket = spacePortals.get(portal.spaceId);
    if (!bucket) spacePortals.set(portal.spaceId, bucket = []);
    bucket.push(i);
  }

  const startIds: readonly number[] = resolveEndpoint(from, portalIndex, spacePortals);
  const goalSet = new Set<number>(resolveEndpoint(to, portalIndex, spacePortals));
  if (!startIds.length || !goalSet.size) {
    return {
      success: false,
      value: null,
      errors: [linkError(
        "disconnected",
        null,
        null,
        null,
        null,
        null,
        "A known portal or space endpoint",
        `No route endpoint matched ${!startIds.length ? from : to}.`,
        "Name an existing portal or space in the compiled route graph.",
      )],
    };
  }
  for (const s of startIds) {
    if (goalSet.has(s)) return { success: true, value: { pieces: [], length: 0 } };
  }

  // Partition outgoing links by support class so walking-only bodies never open non-floor links.
  const floorOutgoing: IAutoMovieEnvironmentRouteGraph.ILink[][] = Array.from(
    { length: graph.portals.length },
    () => [],
  );
  const supportOutgoing: Map<IAutoMovieRouteManner.Support, IAutoMovieEnvironmentRouteGraph.ILink[]>[] = Array.from(
    { length: graph.portals.length },
    () => new Map(),
  );
  const allOutgoing: IAutoMovieEnvironmentRouteGraph.ILink[][] = Array.from(
    { length: graph.portals.length },
    () => [],
  );

  for (const link of graph.links) {
    const src: number | undefined = portalIndex.get(link.from);
    const dst: number | undefined = portalIndex.get(link.to);
    if (src === undefined || dst === undefined) continue;
    allOutgoing[src]!.push(link);
    const nonFloor: IAutoMovieRouteManner.Support | null = firstNonFloorSupport(link);
    if (nonFloor === null) {
      floorOutgoing[src]!.push(link);
    } else {
      let bucket = supportOutgoing[src]!.get(nonFloor);
      if (!bucket) supportOutgoing[src]!.set(nonFloor, bucket = []);
      bucket.push(link);
    }
  }

  const declaredNonFloor = new Set<IAutoMovieRouteManner.Support>();
  for (const manner of body.manners ?? []) {
    if (manner.support !== "floor") declaredNonFloor.add(manner.support);
  }
  const candidatesBySupport = buildCandidates(body, dims);

  const strict = runStrictSearch();
  if (strict !== null) return { success: true, value: strict };

  const diagnosis: planLinkRoute.IError = diagnoseFailure();
  return { success: false, value: null, errors: [diagnosis] };

  function runStrictSearch(): planLinkRoute.IRoute | null {
    const count: number = graph.portals.length;
    const dist = new Float64Array(count).fill(Infinity);
    const prevPortal = new Int32Array(count).fill(-1);
    const prevPiece: (planLinkRoute.IPiece | null)[] = new Array<planLinkRoute.IPiece | null>(count).fill(null);
    const closed = new Uint8Array(count);
    const heap = createIndexMinHeap();

    for (const s of startIds) {
      dist[s] = 0;
      heap.push(0, s);
    }

    while (heap.size() > 0) {
      const u: number = heap.pop();
      if (closed[u]) continue;
      closed[u] = 1;
      if (goalSet.has(u)) return reconstruct(u, prevPortal, prevPiece);

      const uDist: number = dist[u]!;
      // Same-space portal transfer over floor.
      const uPortal = graph.portals[u]!;
      const peers = spacePortals.get(uPortal.spaceId) ?? [];
      for (const v of peers) {
        if (v === u || closed[v]) continue;
        const vPortal = graph.portals[v]!;
        const step: number = distanceBetween(uPortal.frame.position, vPortal.frame.position);
        const nextDist: number = uDist + step;
        if (nextDist < dist[v]!) {
          dist[v] = nextDist;
          prevPortal[v] = u;
          prevPiece[v] = null;
          heap.push(nextDist, v);
        }
      }

      // Open floor-only links.
      for (const link of floorOutgoing[u]!) {
        relaxLink(u, uDist, link);
      }
      // Open ONLY non-floor support buckets that this body explicitly declares.
      for (const sup of declaredNonFloor) {
        const bucket = supportOutgoing[u]!.get(sup);
        if (!bucket) continue;
        for (const link of bucket) {
          relaxLink(u, uDist, link);
        }
      }
    }
    return null;

    function relaxLink(u: number, uDist: number, link: IAutoMovieEnvironmentRouteGraph.ILink): void {
      const v: number = portalIndex.get(link.to)!;
      if (closed[v]) return;
      onLinkOpened?.(link);
      const trial: ILinkTrial = evaluateLink(link);
      if (!trial.ok || !trial.piece) return;
      const nextDist: number = uDist + trial.piece.length;
      if (nextDist < dist[v]!) {
        dist[v] = nextDist;
        prevPortal[v] = u;
        prevPiece[v] = trial.piece;
        heap.push(nextDist, v);
      }
    }
  }

  function diagnoseFailure(): planLinkRoute.IError {
    // Lexicographic search minimizing worst breach excess to report the tightest real blocker.
    const count: number = graph.portals.length;
    const bestExcess = new Float64Array(count).fill(Infinity);
    const bestDist = new Float64Array(count).fill(Infinity);
    const worstError: (planLinkRoute.IError | null)[] = new Array<planLinkRoute.IError | null>(count).fill(null);
    const closed = new Uint8Array(count);
    const heap = createIndexMinHeap();

    for (const s of startIds) {
      bestExcess[s] = 0;
      bestDist[s] = 0;
      heap.push(0, s);
    }

    while (heap.size() > 0) {
      const u: number = heap.pop();
      if (closed[u]) continue;
      closed[u] = 1;
      if (goalSet.has(u)) {
        return worstError[u] ?? linkError(
          "disconnected",
          null,
          null,
          null,
          null,
          null,
          "A traversable sequence of route links",
          `No valid path connects ${from} to ${to}.`,
          "Add a compatible route link or travel manner.",
        );
      }

      const uExcess: number = bestExcess[u]!;
      const uDist: number = bestDist[u]!;
      const uPortal = graph.portals[u]!;
      for (const v of spacePortals.get(uPortal.spaceId) ?? []) {
        if (v === u || closed[v]) continue;
        const step: number = distanceBetween(uPortal.frame.position, graph.portals[v]!.frame.position);
        const nextDist: number = uDist + step;
        if (uExcess < bestExcess[v]! || (uExcess === bestExcess[v]! && nextDist < bestDist[v]!)) {
          bestExcess[v] = uExcess;
          bestDist[v] = nextDist;
          worstError[v] = worstError[u]!;
          heap.push(uExcess * 1e6 + nextDist, v);
        }
      }

      for (const link of allOutgoing[u]!) {
        const v: number = portalIndex.get(link.to)!;
        if (closed[v]) continue;
        const trial: ILinkTrial = evaluateLink(link);
        const edgeExcess: number = trial.ok ? 0 : trial.excess;
        const nextExcess: number = Math.max(uExcess, edgeExcess);
        const nextDist: number = uDist + (trial.piece?.length ?? link.length);
        if (nextExcess < bestExcess[v]! || (nextExcess === bestExcess[v]! && nextDist < bestDist[v]!)) {
          bestExcess[v] = nextExcess;
          bestDist[v] = nextDist;
          worstError[v] = edgeExcess >= uExcess && !trial.ok ? trial.error! : worstError[u]!;
          heap.push(nextExcess * 1e6 + nextDist, v);
        }
      }
    }

    return linkError(
      "disconnected",
      null,
      null,
      null,
      null,
      null,
      "A connected route graph between start and goal",
      `No route connects ${from} to ${to}.`,
      "Connect the spaces with a link or opening.",
    );
  }

  function evaluateLink(link: IAutoMovieEnvironmentRouteGraph.ILink): ILinkTrial {
    // Compute continuous unsupported span across consecutive non-floor sections.
    let linkLength: number = 0;
    let currentUnsupported: number = 0;
    const unsupportedSpans: number[] = new Array<number>(link.sections.length).fill(0);
    const resolvedPoints: IAutoMovieVector3[][] = [];

    for (let i: number = 0; i < link.sections.length; ++i) {
      const section = link.sections[i]!;
      const sup: IAutoMovieRouteManner.Support = sectionSupport(section);
      let pts: IAutoMovieVector3[];
      if (sup === "holds" && section.sites?.length && resolveSite) {
        pts = [];
        for (const ref of section.sites) {
          const pos = resolveSite(ref);
          if (pos === null) {
            return {
              ok: false,
              excess: 1e3,
              error: linkError(
                "missing-site",
                link.connectorId,
                sup,
                null,
                null,
                null,
                `Resolved world position for site ${ref.thing.join("/")}/${ref.site}`,
                `Link ${link.connectorId} references unresolved site ${ref.thing.join("/")}/${ref.site}.`,
                "Provide a valid contact site on the placed part.",
              ),
            };
          }
          pts.push(pos);
        }
      } else {
        pts = [...section.points];
      }
      resolvedPoints.push(pts);
      const secLen: number = polylineLength(pts);
      linkLength += secLen;
      if (sup === "floor") {
        currentUnsupported = 0;
      } else {
        currentUnsupported += secLen;
        unsupportedSpans[i] = currentUnsupported;
      }
    }

    // Back-propagate total contiguous unsupported run to every section in the run.
    for (let i: number = link.sections.length - 2; i >= 0; --i) {
      if (unsupportedSpans[i]! > 0 && unsupportedSpans[i + 1]! > 0) {
        unsupportedSpans[i] = unsupportedSpans[i + 1]!;
      }
    }

    let chosenManner: string | undefined;
    let primarySupport: IAutoMovieRouteManner.Support = "floor";
    const collectedHolds: IAutoMovieVector3[] = [];

    for (let i: number = 0; i < link.sections.length; ++i) {
      const section = link.sections[i]!;
      const sup: IAutoMovieRouteManner.Support = sectionSupport(section);
      if (sup !== "floor") primarySupport = sup;
      const pts: readonly IAutoMovieVector3[] = resolvedPoints[i]!;
      if (sup === "holds") {
        for (const p of pts) {
          const last = collectedHolds.at(-1);
          if (!last || distanceBetween(last, p) > eps) collectedHolds.push(p);
        }
      }
      const candidates = candidatesBySupport.get(sup) ?? [];
      if (!candidates.length) {
        return {
          ok: false,
          excess: 1e4,
          error: linkError(
            "missing-manner",
            link.connectorId,
            sup,
            null,
            null,
            null,
            `A travel manner supporting "${sup}"`,
            `Body lacks a travel manner for support "${sup}" on link ${link.connectorId}.`,
            `Add a "${sup}" travel manner to the body or route over floor links.`,
          ),
        };
      }

      let matched: ICandidateManner | null = null;
      let leastFailure: { error: planLinkRoute.IError; excess: number } | null = null;

      for (const candidate of candidates) {
        const check = checkSection(
          link,
          section,
          sup,
          pts,
          unsupportedSpans[i]!,
          candidate,
          dims,
          eps,
          fluidDepth,
          body.maxWaterDepth,
        );
        if (check === null) {
          matched = candidate;
          break;
        }
        if (leastFailure === null || check.excess < leastFailure.excess) {
          leastFailure = check;
        }
      }

      if (matched === null) {
        return { ok: false, excess: leastFailure!.excess, error: leastFailure!.error };
      }
      if (chosenManner === undefined || (sup !== "floor" && matched.id !== undefined)) {
        chosenManner = matched.id;
      }
    }

    return {
      ok: true,
      excess: 0,
      piece: {
        connectorId: link.connectorId,
        from: link.from,
        to: link.to,
        length: linkLength > 0 ? linkLength : link.length,
        support: primarySupport,
        ...(chosenManner !== undefined ? { manner: chosenManner } : {}),
        ...(collectedHolds.length ? { holds: collectedHolds } : {}),
      },
    };
  }
}

function checkSection(
  link: IAutoMovieEnvironmentRouteGraph.ILink,
  section: IAutoMovieEnvironmentRouteGraph.ISection,
  support: IAutoMovieRouteManner.Support,
  points: readonly IAutoMovieVector3[],
  unsupportedSpan: number,
  manner: ICandidateManner,
  dims: IBodyDimensions,
  eps: number,
  fluidDepth?: planLinkRoute.IProps["fluidDepth"],
  bodyMaxWaterDepth?: number,
): { error: planLinkRoute.IError; excess: number } | null {
  if (section.width + eps < dims.width) {
    const excess: number = dims.width - section.width;
    return {
      excess,
      error: linkError(
        "width",
        link.connectorId,
        support,
        manner.id ?? null,
        section.width,
        dims.width,
        `At least ${dims.width} m of clear width`,
        `Clear width ${section.width} m on link ${link.connectorId} is below body width ${dims.width} m.`,
        "Widen the link or route a narrower body.",
      ),
    };
  }
  if (section.height !== null && section.height + eps < manner.minHeadroom) {
    const excess: number = manner.minHeadroom - section.height;
    return {
      excess,
      error: linkError(
        "headroom",
        link.connectorId,
        support,
        manner.id ?? null,
        section.height,
        manner.minHeadroom,
        `At least ${manner.minHeadroom} m of clear headroom`,
        `Clear height ${section.height} m on link ${link.connectorId} is below required headroom ${manner.minHeadroom} m.`,
        "Raise the opening or provide a travel manner with lower headroom.",
      ),
    };
  }
  if (support === "holds" && manner.maxHoldReach !== undefined) {
    let maxStep: number = 0;
    for (let i: number = 1; i < points.length; ++i) {
      maxStep = Math.max(maxStep, distanceBetween(points[i - 1]!, points[i]!));
    }
    if (maxStep > manner.maxHoldReach + eps) {
      const excess: number = maxStep - manner.maxHoldReach;
      return {
        excess,
        error: linkError(
          "hold-reach",
          link.connectorId,
          support,
          manner.id ?? null,
          maxStep,
          manner.maxHoldReach,
          `Hold spacing at most ${manner.maxHoldReach} m`,
          `Hold spacing ${maxStep} m on link ${link.connectorId} exceeds maximum reach ${manner.maxHoldReach} m.`,
          "Place holds closer together or route a body with greater hold reach.",
        ),
      };
    }
  }
  if (support !== "floor" && manner.maxUnsupportedSpan !== undefined && unsupportedSpan > manner.maxUnsupportedSpan + eps) {
    const excess: number = unsupportedSpan - manner.maxUnsupportedSpan;
    return {
      excess,
      error: linkError(
        "unsupported-span",
        link.connectorId,
        support,
        manner.id ?? null,
        unsupportedSpan,
        manner.maxUnsupportedSpan,
        `Unsupported span at most ${manner.maxUnsupportedSpan} m`,
        `Unsupported span ${unsupportedSpan} m on link ${link.connectorId} exceeds maximum ${manner.maxUnsupportedSpan} m.`,
        "Shorten the unsupported span or add intermediate floor support.",
      ),
    };
  }
  const maxAllowedDepth: number | undefined =
    support === "fluid"
      ? (manner.maxDepth ?? bodyMaxWaterDepth)
      : bodyMaxWaterDepth;
  if (maxAllowedDepth !== undefined && fluidDepth) {
    const depth: number | null = fluidDepth(section, link);
    if (depth !== null && depth > maxAllowedDepth + eps) {
      const excess: number = depth - maxAllowedDepth;
      return {
        excess,
        error: linkError(
          "depth",
          link.connectorId,
          support,
          manner.id ?? null,
          depth,
          maxAllowedDepth,
          `Fluid depth at most ${maxAllowedDepth} m`,
          `Fluid depth ${depth} m on link ${link.connectorId} exceeds maximum tolerated depth ${maxAllowedDepth} m.`,
          "Lower the fluid level or provide a travel manner tolerating greater depth.",
        ),
      };
    }
  }
  return null;
}

function buildCandidates(
  body: IAutoMovieRoutePlan.IBody,
  dims: IBodyDimensions,
): Map<IAutoMovieRouteManner.Support, ICandidateManner[]> {
  const bySupport = new Map<IAutoMovieRouteManner.Support, ICandidateManner[]>();
  const explicitFloor: ICandidateManner[] = [];

  for (const manner of body.manners ?? []) {
    const candidate: ICandidateManner = {
      id: manner.id,
      support: manner.support,
      minHeadroom: manner.minHeadroom ?? dims.height,
      maxHoldReach: manner.maxHoldReach,
      maxUnsupportedSpan: manner.maxUnsupportedSpan,
      maxDepth: manner.maxDepth,
    };
    if (manner.support === "floor") {
      explicitFloor.push(candidate);
    } else {
      let list = bySupport.get(manner.support);
      if (!list) bySupport.set(manner.support, list = []);
      list.push(candidate);
    }
  }

  // Prefer upright floor traversal before lower-headroom floor manners (such as crawling).
  const uprightExplicit = explicitFloor.filter((m) => m.minHeadroom >= dims.height);
  const crouchedExplicit = explicitFloor
    .filter((m) => m.minHeadroom < dims.height)
    .sort((a, b) => b.minHeadroom - a.minHeadroom);
  const floorList: ICandidateManner[] = [
    ...uprightExplicit,
    ...(uprightExplicit.length === 0
      ? [{
          id: undefined,
          support: "floor" as const,
          minHeadroom: dims.height,
          maxHoldReach: undefined,
          maxUnsupportedSpan: undefined,
          maxDepth: undefined,
        }]
      : []),
    ...crouchedExplicit,
  ];
  bySupport.set("floor", floorList);
  return bySupport;
}

function sectionSupport(section: IAutoMovieEnvironmentRouteGraph.ISection): IAutoMovieRouteManner.Support {
  return section.support ?? (section.kind === "carried" ? "carrier" : "floor");
}

function firstNonFloorSupport(
  link: IAutoMovieEnvironmentRouteGraph.ILink,
): IAutoMovieRouteManner.Support | null {
  for (const section of link.sections) {
    const sup = sectionSupport(section);
    if (sup !== "floor") return sup;
  }
  return null;
}

function resolveEndpoint(
  endpoint: string,
  portalIndex: ReadonlyMap<string, number>,
  spacePortals: ReadonlyMap<string, readonly number[]>,
): readonly number[] {
  const direct = portalIndex.get(endpoint);
  if (direct !== undefined) return [direct];
  return spacePortals.get(endpoint) ?? [];
}

function reconstruct(
  goal: number,
  prevPortal: Int32Array,
  prevPiece: readonly (planLinkRoute.IPiece | null)[],
): planLinkRoute.IRoute {
  const pieces: planLinkRoute.IPiece[] = [];
  for (let cur: number = goal; prevPortal[cur] !== -1; cur = prevPortal[cur]!) {
    const piece = prevPiece[cur];
    if (piece !== null) pieces.push(piece);
  }
  pieces.reverse();
  const length: number = pieces.reduce((sum, piece) => sum + piece.length, 0);
  return { pieces, length };
}

function measureBody(body: IAutoMovieRoutePlan.IBody): IBodyDimensions {
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  for (const shape of body.shapes) {
    const { vertices, radius } = prepareSeparationCore(shape);
    for (let i: number = 0; i < vertices.length; i += 3) {
      const vx: number = vertices[i]!;
      const vy: number = vertices[i + 1]!;
      const vz: number = vertices[i + 2]!;
      if (vx - radius < minX) minX = vx - radius;
      if (vx + radius > maxX) maxX = vx + radius;
      if (vy - radius < minY) minY = vy - radius;
      if (vy + radius > maxY) maxY = vy + radius;
      if (vz - radius < minZ) minZ = vz - radius;
      if (vz + radius > maxZ) maxZ = vz + radius;
    }
  }
  if (minX === Infinity) return { width: 0, height: 0 };
  return {
    width: Math.max(0, Math.min(maxX - minX, maxZ - minZ)),
    height: Math.max(0, maxY - minY),
  };
}

function distanceBetween(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return hypotBinary64(b.x - a.x, b.y - a.y, b.z - a.z);
}

function polylineLength(points: readonly IAutoMovieVector3[]): number {
  let sum: number = 0;
  for (let i: number = 1; i < points.length; ++i) {
    sum += distanceBetween(points[i - 1]!, points[i]!);
  }
  return sum;
}

export namespace planLinkRoute {
  /** Request to route a body over a compiled environment route graph using its physical travel manners. */
  export interface IProps {
    readonly graph: IAutoMovieEnvironmentRouteGraph;
    /** Starting portal id or space id. */
    readonly from: string;
    /** Target portal id or space id. */
    readonly to: string;
    /** Routed body with solid shapes and optional travel manners. */
    readonly body: IAutoMovieRoutePlan.IBody;
    /**
     * Optional dynamic site position resolver for placed parts (such as a rolling ladder),
     * returning the site's current world position in metres.
     */
    readonly resolveSite?: (ref: IAutoMovieRouteManner.ISiteRef) => IAutoMovieVector3 | null;
    /** Optional fluid depth lookup in metres for `"fluid"` sections. */
    readonly fluidDepth?: (
      section: IAutoMovieEnvironmentRouteGraph.ISection,
      link: IAutoMovieEnvironmentRouteGraph.ILink,
    ) => number | null;
    /** Optional callback invoked whenever the strict search inspects a link. */
    readonly onLinkOpened?: (link: IAutoMovieEnvironmentRouteGraph.ILink) => void;
  }

  /** One traversed link piece of a graph route, holding no pose and no time. */
  export interface IPiece {
    readonly connectorId: string;
    readonly from: string;
    readonly to: string;
    readonly length: number;
    readonly support: IAutoMovieRouteManner.Support;
    /** Selected manner id from {@link IAutoMovieRoutePlan.IBody.manners}, omitted for default floor traversal. */
    readonly manner?: string;
    /** Resolved world hold coordinates along `"holds"` sections, when present. */
    readonly holds?: readonly IAutoMovieVector3[];
  }

  /** Solved route over graph links. */
  export interface IRoute {
    readonly pieces: readonly IPiece[];
    readonly length: number;
  }

  /** Category of physical limit or missing capability that blocked a graph route. */
  export type ErrorKind =
    | "missing-manner"
    | "headroom"
    | "width"
    | "hold-reach"
    | "unsupported-span"
    | "depth"
    | "missing-site"
    | "disconnected";

  /** Physical limit or missing capability that blocked a graph route. */
  export interface IError extends IAutoMovieErrorBase<"route", ErrorKind> {
    readonly connectorId: string | null;
    readonly support: IAutoMovieRouteManner.Support | null;
    readonly manner: string | null;
    readonly measured: number | null;
    readonly bound: number | null;
  }
}

interface IBodyDimensions {
  readonly width: number;
  readonly height: number;
}

interface ICandidateManner {
  readonly id: string | undefined;
  readonly support: IAutoMovieRouteManner.Support;
  readonly minHeadroom: number;
  readonly maxHoldReach: number | undefined;
  readonly maxUnsupportedSpan: number | undefined;
  readonly maxDepth: number | undefined;
}

interface ILinkTrial {
  readonly ok: boolean;
  readonly piece?: planLinkRoute.IPiece;
  readonly error?: planLinkRoute.IError;
  readonly excess: number;
}

function linkError(
  kind: planLinkRoute.ErrorKind,
  connectorId: string | null,
  support: IAutoMovieRouteManner.Support | null,
  manner: string | null,
  measured: number | null,
  bound: number | null,
  expected: string,
  reason: string,
  fix: string,
): planLinkRoute.IError {
  return {
    domain: "route",
    kind,
    severity: "error",
    path: connectorId === null ? "$input.graph" : `$input.graph.links[${connectorId}]`,
    value: measured,
    expected,
    reason,
    fix,
    connectorId,
    support,
    manner,
    measured,
    bound,
  };
}
