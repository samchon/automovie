import type {
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { finiteBinary64Grid } from "../binary64/finiteBinary64Grid";
import { prepareCompose, preparePoint } from "../rigid-transforms/rigidTransform";
import type { IEnvironmentLinkState } from "./IEnvironmentLinkState";
import type { IEnvironmentSpaceGraph } from "./IEnvironmentSpaceGraph";
import type { IInterSpaceLinkSpec } from "./IInterSpaceLinkSpec";
import type { IJoinedLinkRefusal } from "./IJoinedLinkRefusal";
import type { IJoinedRouteBody } from "./IJoinedRouteBody";
import type { IJoinedRouteGraph } from "./IJoinedRouteGraph";
import type { IPreparedEnvironmentLinks } from "./IPreparedEnvironmentLinks";
import { internalLinkRefusals } from "./internalLinkRefusals";
import { reverseRouteSection } from "./reverseRouteSection";
import { routeJoinedSpaces } from "./routeJoinedSpaces";
import { routeSites } from "./routeSites";

/** Resolve a rounded boundary using the original coordinates, before subtraction. */
function exceedsReach(
  a: IAutoMovieRigidTransform["position"], b: IAutoMovieRigidTransform["position"],
  length: number, reach: number, axes: "all" | "horizontal" | "vertical" = "all",
): boolean {
  if (reach === Infinity) return false;
  if (reach >= 0 && reach < Infinity) {
    // Nested rounded norms can overflow near the largest finite limit.
    // Only take the fast comparison outside their rounding interval.
    if (length < Infinity &&
        Math.abs(length - reach) > 16 * (Number.EPSILON * length + Number.MIN_VALUE))
      return length > reach;
  } else return true;
  const grid = finiteBinary64Grid([a.x, a.y, a.z, b.x, b.y, b.z, reach]);
  const dx = axes === "vertical" ? 0n : grid[0]! - grid[3]!;
  const dy = axes === "horizontal" ? 0n : grid[1]! - grid[4]!;
  const dz = axes === "vertical" ? 0n : grid[2]! - grid[5]!;
  return dx * dx + dy * dy + dz * dz > grid[6]! * grid[6]!;
}

const DEFAULT_LINK_WIDTH: number = 1;
const EMPTY_GRAPH: IAutoMovieEnvironmentRouteGraph = Object.freeze({
  portals: Object.freeze([]),
  links: Object.freeze([]),
});

interface ILinkEnds {
  readonly ordinal: number;
  readonly fromId: string;
  readonly toId: string;
}

type IPreparedLinkEntry = ILinkEnds & ({
  readonly refusals: readonly IJoinedLinkRefusal[];
} | {
  readonly spec: IInterSpaceLinkSpec;
  readonly fromPortal: IAutoMovieEnvironmentRouteGraph.IPortal | undefined;
  readonly toPortal: IAutoMovieEnvironmentRouteGraph.IPortal | undefined;
  readonly clearWidth: number;
  readonly clearHeight: number | null;
});

function minNullable(a: number | null, b: number | null): number | null {
  if (a === null) return b;
  if (b === null) return a;
  return a < b ? a : b;
}

/**
 * Prepare qualified portals, internal links, and static portal-component
 * adjacency once for separately declared space occurrences (#8813).
 *
 * Inter-space link admission uses exact inclusive binary64 inequalities with no
 * blanket epsilon: explicit reach, control, width, height, sill, and gap limits
 * admit exact equality and refuse any positive excess.
 */
export function prepareJoinedEnvironmentLinks(props: {
  readonly spaces: readonly IEnvironmentSpaceGraph[];
  readonly links: readonly IInterSpaceLinkSpec[];
  readonly body?: IJoinedRouteBody;
}): IPreparedEnvironmentLinks {
  const { body } = props;
  const basePortals: IAutoMovieEnvironmentRouteGraph.IPortal[] = [];
  const baseLinks: IAutoMovieEnvironmentRouteGraph.ILink[] = [];
  const baseOutgoing = new Map<string, IAutoMovieEnvironmentRouteGraph.ILink[]>();
  const basePortalById = new Map<string, IAutoMovieEnvironmentRouteGraph.IPortal>();
  const preparedEntries: IPreparedLinkEntry[] = [];

  const qualify = (occurrenceId: string, id: string): string =>
    `${occurrenceId}/${id}`;

  // Discover every spelling before assigning keys. A later moving endpoint
  // can collide with a static portal even when the link is currently closed.
  const pairs = new Map<string, Map<string, string>>();
  const spellings = new Set<string>();
  const ambiguous = new Set<string>();
  function register(owner: string, id: string): void {
    let row = pairs.get(owner);
    if (!row) pairs.set(owner, row = new Map());
    if (row.has(id)) return;
    const raw = qualify(owner, id);
    if (spellings.has(raw)) ambiguous.add(raw);
    else spellings.add(raw);
    row.set(id, raw);
  }
  const spaces = props.spaces.map(({ occurrenceId, frame, graph }) => {
    const { portals, links } = graph;
    for (const portal of portals) register(occurrenceId, portal.id);
    for (const link of links) {
      register(occurrenceId, link.from);
      register(occurrenceId, link.to);
    }
    return { occurrenceId, frame, portals, links };
  });
  const declarations = props.links.map((spec) => {
    const { fromOccurrence, fromPortal, toOccurrence, toPortal } = spec;
    register(fromOccurrence, fromPortal);
    register(toOccurrence, toPortal);
    return { spec, fromOccurrence, fromPortal, toOccurrence, toPortal };
  });
  // Every legacy key contains a slash. Escape only in this disjoint
  // namespace, including literal percent signs, with no Unicode conversion.
  function escapePart(value: string): string {
    return value.replaceAll("%", "%25").replaceAll("/", "%2F");
  }
  if (ambiguous.size)
    for (const [owner, row] of pairs)
      for (const [id, raw] of row)
        if (ambiguous.has(raw)) row.set(id, escapePart(owner) + "%00" + escapePart(id));
  function endpoint(owner: string, id: string): string {
    return pairs.get(owner)!.get(id)!;
  }

  // 1. Qualify and transform each space occurrence's portals and internal links ONCE.
  for (const space of spaces) {
    const composeFrame = space.frame ? prepareCompose(space.frame) : null;
    const mapPoint = space.frame ? preparePoint(space.frame) : null;
    for (const portal of space.portals) {
      const qid: string = endpoint(space.occurrenceId, portal.id);
      const mapped: IAutoMovieEnvironmentRouteGraph.IPortal = {
        ...portal,
        id: qid,
        spaceId: qualify(space.occurrenceId, portal.spaceId),
        frame: composeFrame ? composeFrame(portal.frame) : portal.frame,
      };
      basePortals.push(mapped);
      basePortalById.set(qid, mapped);
    }
    for (const link of space.links) {
      const fromId: string = endpoint(space.occurrenceId, link.from);
      const toId: string = endpoint(space.occurrenceId, link.to);
      const mapped: IAutoMovieEnvironmentRouteGraph.ILink = {
        ...link,
        connectorId: qualify(space.occurrenceId, link.connectorId),
        from: fromId,
        to: toId,
        sections: link.sections.map((section) => ({
          ...section,
          spaceId: qualify(space.occurrenceId, section.spaceId),
          ...(section.sites && {
            sites: section.sites.map((ref) => ({
              ...ref, thing: [space.occurrenceId, ...ref.thing] as const,
            })),
          }),
          points: mapPoint
            ? ([
                mapPoint(section.points[0]),
                mapPoint(section.points[1]),
                ...section.points.slice(2).map(mapPoint),
              ] as const)
            : section.points,
        })),
      };
      if (body) {
        const refusals = internalLinkRefusals(mapped, basePortalById, body);
        if (refusals.length) {
          preparedEntries.push({ ordinal: preparedEntries.length, fromId, toId, refusals });
          continue;
        }
      }
      baseLinks.push(mapped);
      const list = baseOutgoing.get(fromId);
      if (list) list.push(mapped);
      else baseOutgoing.set(fromId, [mapped]);
    }
  }

  // 2. Pre-resolve declared inter-space link endpoints and static clearances ONCE in declaration order.
  for (const { spec, fromOccurrence, fromPortal: from, toOccurrence, toPortal: to } of declarations) {
    const fromId: string = endpoint(fromOccurrence, from);
    const toId: string = endpoint(toOccurrence, to);
    const fromPortal = basePortalById.get(fromId);
    const toPortal = basePortalById.get(toId);
    const portalWidth: number | undefined =
      fromPortal?.width !== undefined && toPortal?.width !== undefined
        ? Math.min(fromPortal.width, toPortal.width)
        : (fromPortal?.width ?? toPortal?.width);
    const clearWidth: number = spec.width ?? portalWidth ?? DEFAULT_LINK_WIDTH;
    const clearHeight: number | null =
      spec.height !== undefined
        ? spec.height
        : minNullable(fromPortal?.height ?? null, toPortal?.height ?? null);
    preparedEntries.push({
      ordinal: preparedEntries.length,
      spec,
      fromId,
      toId,
      fromPortal,
      toPortal,
      clearWidth,
      clearHeight,
    });
  }

  // A full instant never needs weak components. On the first scoped route,
  // build them once, retaining only the bucket shared by each component.
  let buckets: ReadonlyMap<string, readonly IPreparedLinkEntry[]> | undefined;
  function components(): ReadonlyMap<string, readonly IPreparedLinkEntry[]> {
    const neighbors = new Map<string, string[]>();
    function connect(a: string, b: string): void {
      const list = neighbors.get(a);
      if (list) list.push(b);
      else neighbors.set(a, [b]);
    }
    for (const { from, to } of baseLinks) {
      connect(from, to);
      connect(to, from);
    }
    for (const { fromId, toId } of preparedEntries) {
      connect(fromId, toId);
      connect(toId, fromId);
    }
    const index = new Map<string, IPreparedLinkEntry[]>();
    for (const entry of preparedEntries) {
      let bucket = index.get(entry.fromId);
      if (!bucket) {
        bucket = [];
        const stack: string[] = [entry.fromId];
        index.set(entry.fromId, bucket);
        while (stack.length) {
          for (const next of neighbors.get(stack.pop()!)!) {
            if (index.has(next)) continue;
            index.set(next, bucket);
            stack.push(next);
          }
        }
      }
      bucket.push(entry);
    }
    return index;
  }

  function demandedEntriesFor(from: string, to: string): readonly IPreparedLinkEntry[] {
    if (!preparedEntries.length) return preparedEntries;
    buckets ??= components();
    const a = buckets.get(from);
    const b = buckets.get(to);
    if (!a) return b ?? [];
    if (!b || a === b) return a;
    // Disconnected endpoints still owe both sets of refusals in declaration order.
    const merged: IPreparedLinkEntry[] = [];
    let i: number = 0;
    let j: number = 0;
    while (i < a.length || j < b.length) {
      if (j === b.length || (i < a.length && a[i]!.ordinal < b[j]!.ordinal))
        merged.push(a[i++]!);
      else merged.push(b[j++]!);
    }
    return merged;
  }

  function evaluateEntries(
    entries: readonly IPreparedLinkEntry[],
    state: IEnvironmentLinkState,
    buildGraph: boolean,
  ): IJoinedRouteGraph {
    const dynamicOutgoing = new Map<string, IAutoMovieEnvironmentRouteGraph.ILink[]>();
    const dynamicLinks: IAutoMovieEnvironmentRouteGraph.ILink[] = [];
    const extraPortals: IAutoMovieEnvironmentRouteGraph.IPortal[] = [];
    const addedPortals = buildGraph ? new Set<string>() : null;
    const refusals: IJoinedLinkRefusal[] = [];

    const pushDynamicEdge = (edge: IAutoMovieEnvironmentRouteGraph.ILink): void => {
      if (buildGraph) dynamicLinks.push(edge);
      const list = dynamicOutgoing.get(edge.from);
      if (list) list.push(edge);
      else dynamicOutgoing.set(edge.from, [edge]);
    };

    const frames = new Map<string, IAutoMovieRigidTransform | undefined>();
    const controls = new Map<string, number | undefined>();
    function frame(
      id: string, occurrence: string, port: string,
      portal: IAutoMovieEnvironmentRouteGraph.IPortal | undefined,
    ): IAutoMovieRigidTransform | undefined {
      if (!frames.has(id)) frames.set(id, state.portFrame(occurrence, port) ?? portal?.frame);
      return frames.get(id);
    }

    for (const entry of entries) {
      if ("refusals" in entry) {
        refusals.push(...entry.refusals);
        continue;
      }
      const { spec, fromId, toId, fromPortal, toPortal, clearWidth, clearHeight } = entry;
      const fromFrame = frame(fromId, spec.fromOccurrence, spec.fromPortal, fromPortal);
      const toFrame = frame(toId, spec.toOccurrence, spec.toPortal, toPortal);

      if (!fromFrame || !toFrame) {
        refusals.push({
          linkId: spec.id,
          kind: "missing-port",
          measured: null,
          limit: null,
          message: `Link "${spec.id}" references a missing port frame (${!fromFrame ? fromId : toId})`,
        });
        continue;
      }

      const dx: number = toFrame.position.x - fromFrame.position.x;
      const dy: number = toFrame.position.y - fromFrame.position.y;
      const dz: number = toFrame.position.z - fromFrame.position.z;
      const dist3: number = hypotBinary64(hypotBinary64(dx, dy), dz);
      const crossing = spec.support === undefined || spec.support === "none";
      const horizGap: number = !crossing || body?.maxGap === undefined ? 0 : hypotBinary64(dx, dz);
      const sillStep: number = crossing ? Math.abs(dy) : 0;

      // Exact inclusive reach check (no blanket epsilon).
      if (spec.reach !== undefined && exceedsReach(fromFrame.position, toFrame.position, dist3, spec.reach)) {
        refusals.push({
          linkId: spec.id,
          kind: "reach",
          measured: dist3,
          limit: spec.reach,
          message: `Link "${spec.id}" ports are ${dist3} m apart, exceeding reach ${spec.reach} m`,
        });
        continue;
      }

      // Exact inclusive control range check (no blanket epsilon).
      if (spec.control !== undefined) {
        const { name } = spec.control;
        if (!controls.has(name)) controls.set(name, state.controlValue?.(name));
        const value: number | undefined = controls.get(name);
        const measured = value !== undefined && value > -Infinity && value < Infinity ? value : null;
        if (measured !== null && measured >= spec.control.min && measured <= spec.control.max) {
          // Both ends of the authored interval are included.
        } else {
          refusals.push({
            linkId: spec.id,
            kind: "control",
            measured,
            limit:
              value !== undefined && value < spec.control.min
                ? spec.control.min
                : spec.control.max,
            message: `Link "${spec.id}" control "${spec.control.name}" value ${value ?? "undefined"} lies outside [${spec.control.min}, ${spec.control.max}]`,
          });
          continue;
        }
      }

      // Exact inclusive physical body limits: width, height, sill, and horizontal gap.
      let blockedByBody: boolean = false;
      if (body) {
        if (clearWidth < body.width) {
          refusals.push({
            linkId: spec.id,
            kind: "width",
            measured: clearWidth,
            limit: body.width,
            message: `Link "${spec.id}" width ${clearWidth} m is below body width ${body.width} m`,
          });
          blockedByBody = true;
        }
        if (clearHeight !== null && clearHeight < body.height) {
          refusals.push({
            linkId: spec.id,
            kind: "height",
            measured: clearHeight,
            limit: body.height,
            message: `Link "${spec.id}" height ${clearHeight} m is below body height ${body.height} m`,
          });
          blockedByBody = true;
        }
        if (
          body.maxStepHeight !== undefined &&
          crossing && exceedsReach(fromFrame.position, toFrame.position, sillStep, body.maxStepHeight, "vertical")
        ) {
          refusals.push({
            linkId: spec.id,
            kind: "sill",
            measured: sillStep,
            limit: body.maxStepHeight,
            message: `Link "${spec.id}" sill ${sillStep} m exceeds body step limit ${body.maxStepHeight} m`,
          });
          blockedByBody = true;
        }
        if (body.maxGap !== undefined && crossing &&
            exceedsReach(fromFrame.position, toFrame.position, horizGap, body.maxGap, "horizontal")) {
          refusals.push({
            linkId: spec.id,
            kind: "gap",
            measured: horizGap,
            limit: body.maxGap,
            message: `Link "${spec.id}" gap ${horizGap} m exceeds body gap limit ${body.maxGap} m`,
          });
          blockedByBody = true;
        }
      }
      if (blockedByBody) continue;

      if (buildGraph) {
        if (!fromPortal && !addedPortals!.has(fromId)) {
          addedPortals!.add(fromId);
          extraPortals.push({
            id: fromId,
            spaceId: spec.fromSpace ?? spec.fromOccurrence,
            kind: "stop",
            frame: fromFrame,
            width: clearWidth,
            height: clearHeight,
          });
        }
        if (!toPortal && !addedPortals!.has(toId)) {
          addedPortals!.add(toId);
          extraPortals.push({
            id: toId,
            spaceId: spec.toSpace ?? spec.toOccurrence,
            kind: "stop",
            frame: toFrame,
            width: clearWidth,
            height: clearHeight,
          });
        }
      }

      const dir = spec.direction ?? "both";
      const sites = spec.support === "holds" ? spec.sites ?? routeSites(
        [spec.fromOccurrence, spec.fromPortal], [spec.toOccurrence, spec.toPortal],
      ) : undefined;
      const forwardSection: IAutoMovieEnvironmentRouteGraph.ISection = {
        kind: dy === 0 ? "level" : "grade",
        ...(spec.support !== undefined && { support: spec.support }),
        ...(sites?.length && { sites }),
        points: [fromFrame.position, toFrame.position],
        spaceId: spec.fromSpace ?? spec.fromOccurrence,
        surfaceId: null,
        width: clearWidth,
        height: clearHeight,
        availableStart: null,
      };

      if (dir !== "to-from") {
        pushDynamicEdge({
          connectorId: spec.id,
          from: fromId,
          to: toId,
          length: dist3,
          ...(spec.duration !== undefined && { duration: spec.duration }),
          sections: [forwardSection],
          fixtureId: null,
        });
      } else {
        refusals.push({
          linkId: spec.id,
          kind: "one-way",
          measured: null,
          limit: null,
          message: `Link "${spec.id}" is one-way (${toId} -> ${fromId}); reverse traversal refused`,
        });
      }

      if (dir !== "from-to") {
        pushDynamicEdge({
          connectorId: spec.id,
          from: toId,
          to: fromId,
          length: dist3,
          ...(spec.duration !== undefined && { duration: spec.duration }),
          sections: [{ ...reverseRouteSection(forwardSection), spaceId: spec.toSpace ?? spec.toOccurrence }],
          fixtureId: null,
        });
      } else {
        refusals.push({
          linkId: spec.id,
          kind: "one-way",
          measured: null,
          limit: null,
          message: `Link "${spec.id}" is one-way (${fromId} -> ${toId}); reverse traversal refused`,
        });
      }
    }

    let portals: readonly IAutoMovieEnvironmentRouteGraph.IPortal[] | undefined;
    let links: readonly IAutoMovieEnvironmentRouteGraph.ILink[] | undefined;
    return {
      graph: buildGraph
        ? {
            get portals() {
              portals ??= extraPortals.length ? basePortals.concat(extraPortals) : basePortals;
              return portals;
            },
            get links() {
              links ??= dynamicLinks.length ? baseLinks.concat(dynamicLinks) : baseLinks;
              return links;
            },
          }
        : EMPTY_GRAPH,
      outgoing: baseOutgoing,
      dynamicOutgoing,
      refusals,
    };
  }

  return {
    portalId: (owner, id) => pairs.get(owner)?.get(id),
    isAmbiguousPortalId: (id) => ambiguous.has(id),
    at(state: IEnvironmentLinkState): IJoinedRouteGraph {
      return evaluateEntries(preparedEntries, state, true);
    },
    graphAt(request) {
      const { from, to } = request;
      if (ambiguous.has(from) || ambiguous.has(to))
        return { graph: EMPTY_GRAPH, outgoing: new Map(), dynamicOutgoing: new Map(), refusals: [] };
      const { state } = request;
      return evaluateEntries(demandedEntriesFor(from, to), state, from === to);
    },
    routeAt(request) {
      const { from, to, includeGlobalRefusals = false } = request;
      if (!includeGlobalRefusals && (ambiguous.has(from) || ambiguous.has(to)))
        return { reachable: false, portals: [], connectors: [], length: 0, edgesRead: 0, refusals: [] };
      if (from === to && !includeGlobalRefusals && basePortalById.has(from)) {
        return {
          reachable: true,
          portals: [from],
          connectors: [],
          length: 0,
          edgesRead: 0,
          refusals: [],
        };
      }
      const entries = includeGlobalRefusals
        ? preparedEntries
        : demandedEntriesFor(from, to);
      const joined = evaluateEntries(entries, request.state, from === to);
      return routeJoinedSpaces({ joined, from, to });
    },
  };
}
