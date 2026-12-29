import type {
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { prepareCompose, preparePoint } from "../rigid-transforms/rigidTransform";
import type { IEnvironmentLinkState } from "./IEnvironmentLinkState";
import type { IEnvironmentSpaceGraph } from "./IEnvironmentSpaceGraph";
import type { IInterSpaceLinkSpec } from "./IInterSpaceLinkSpec";
import type { IJoinedLinkRefusal } from "./IJoinedLinkRefusal";
import type { IJoinedRouteBody } from "./IJoinedRouteBody";
import type { IJoinedRouteGraph } from "./IJoinedRouteGraph";
import type { IPreparedEnvironmentLinks } from "./IPreparedEnvironmentLinks";
import { routeJoinedSpaces } from "./routeJoinedSpaces";

const DEFAULT_LINK_WIDTH: number = 1;
const SLICE_CACHE_LIMIT: number = 64;
const EMPTY_GRAPH: IAutoMovieEnvironmentRouteGraph = Object.freeze({
  portals: Object.freeze([]),
  links: Object.freeze([]),
});

interface IPreparedLinkEntry {
  readonly spec: IInterSpaceLinkSpec;
  readonly fromId: string;
  readonly toId: string;
  readonly fromPortal: IAutoMovieEnvironmentRouteGraph.IPortal | undefined;
  readonly toPortal: IAutoMovieEnvironmentRouteGraph.IPortal | undefined;
  readonly clearWidth: number;
  readonly clearHeight: number | null;
}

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
 * admit exact equality and refuse any positive excess or nonfinite measurement.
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
  const componentAdj = new Map<string, string[]>();

  const qualify = (occurrenceId: string, id: string): string =>
    `${occurrenceId}/${id}`;

  const addUndirected = (a: string, b: string): void => {
    const listA = componentAdj.get(a);
    if (listA) listA.push(b);
    else componentAdj.set(a, [b]);
    const listB = componentAdj.get(b);
    if (listB) listB.push(a);
    else componentAdj.set(b, [a]);
  };

  // 1. Qualify and transform each space occurrence's portals and internal links ONCE.
  for (const space of props.spaces) {
    const composeFrame = space.frame ? prepareCompose(space.frame) : null;
    const mapPoint = space.frame ? preparePoint(space.frame) : null;
    for (const portal of space.graph.portals) {
      const qid: string = qualify(space.occurrenceId, portal.id);
      const mapped: IAutoMovieEnvironmentRouteGraph.IPortal = {
        ...portal,
        id: qid,
        spaceId: qualify(space.occurrenceId, portal.spaceId),
        frame: composeFrame ? composeFrame(portal.frame) : portal.frame,
      };
      basePortals.push(mapped);
      basePortalById.set(qid, mapped);
    }
    for (const link of space.graph.links) {
      const fromId: string = qualify(space.occurrenceId, link.from);
      const toId: string = qualify(space.occurrenceId, link.to);
      const mapped: IAutoMovieEnvironmentRouteGraph.ILink = {
        ...link,
        connectorId: qualify(space.occurrenceId, link.connectorId),
        from: fromId,
        to: toId,
        sections: link.sections.map((section) => ({
          ...section,
          spaceId: qualify(space.occurrenceId, section.spaceId),
          points: mapPoint
            ? ([
                mapPoint(section.points[0]),
                mapPoint(section.points[1]),
                ...section.points.slice(2).map(mapPoint),
              ] as const)
            : section.points,
        })),
      };
      baseLinks.push(mapped);
      const list = baseOutgoing.get(fromId);
      if (list) list.push(mapped);
      else baseOutgoing.set(fromId, [mapped]);
      addUndirected(fromId, toId);
    }
  }

  // 2. Pre-resolve declared inter-space link endpoints and static clearances ONCE in declaration order.
  const preparedEntries: IPreparedLinkEntry[] = props.links.map((spec) => {
    const fromId: string = qualify(spec.fromOccurrence, spec.fromPortal);
    const toId: string = qualify(spec.toOccurrence, spec.toPortal);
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
    addUndirected(fromId, toId);
    return {
      spec,
      fromId,
      toId,
      fromPortal,
      toPortal,
      clearWidth,
      clearHeight,
    };
  });

  // Instance-local demanded-slice cache (discarded with this handle; no global cache).
  const sliceCache = new Map<string, readonly IPreparedLinkEntry[]>();
  function demandedEntriesFor(from: string, to: string): readonly IPreparedLinkEntry[] {
    const key: string = `${from}\0${to}`;
    const cached = sliceCache.get(key);
    if (cached !== undefined) return cached;

    const visited = new Set<string>();
    const queue: string[] = [];
    for (const seed of [from, to]) {
      if (!visited.has(seed)) {
        visited.add(seed);
        queue.push(seed);
      }
    }
    for (let head: number = 0; head < queue.length; ++head) {
      const neighbors = componentAdj.get(queue[head]!);
      if (!neighbors) continue;
      for (const next of neighbors) {
        if (!visited.has(next)) {
          visited.add(next);
          queue.push(next);
        }
      }
    }

    const demanded: IPreparedLinkEntry[] = [];
    for (const entry of preparedEntries) {
      if (visited.has(entry.fromId) || visited.has(entry.toId)) {
        demanded.push(entry);
      }
    }
    if (sliceCache.size < SLICE_CACHE_LIMIT) {
      sliceCache.set(key, demanded);
    }
    return demanded;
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

    for (const entry of entries) {
      const { spec, fromId, toId, fromPortal, toPortal, clearWidth, clearHeight } = entry;
      const fromFrame: IAutoMovieRigidTransform | undefined =
        state.portFrame(spec.fromOccurrence, spec.fromPortal) ??
        fromPortal?.frame;
      const toFrame: IAutoMovieRigidTransform | undefined =
        state.portFrame(spec.toOccurrence, spec.toPortal) ??
        toPortal?.frame;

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
      const horizGap: number = hypotBinary64(dx, dz);
      const sillStep: number = Math.abs(dy);

      // Exact inclusive reach check (no blanket epsilon; NaN fails).
      if (spec.reach !== undefined && !(dist3 <= spec.reach)) {
        refusals.push({
          linkId: spec.id,
          kind: "reach",
          measured: dist3,
          limit: spec.reach,
          message: `Link "${spec.id}" ports are ${dist3} m apart, exceeding reach ${spec.reach} m`,
        });
        continue;
      }

      // Exact inclusive control range check (no blanket epsilon; NaN fails).
      if (spec.control !== undefined) {
        const value: number | undefined = state.controlValue?.(spec.control.name);
        if (
          value === undefined ||
          !(value >= spec.control.min && value <= spec.control.max)
        ) {
          refusals.push({
            linkId: spec.id,
            kind: "control",
            measured: value ?? null,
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
        if (!(clearWidth >= body.width)) {
          refusals.push({
            linkId: spec.id,
            kind: "width",
            measured: clearWidth,
            limit: body.width,
            message: `Link "${spec.id}" width ${clearWidth} m is below body width ${body.width} m`,
          });
          blockedByBody = true;
        }
        if (clearHeight !== null && !(clearHeight >= body.height)) {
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
          !(sillStep <= body.maxStepHeight)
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
        if (body.maxGap !== undefined && !(horizGap <= body.maxGap)) {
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
            spaceId: spec.fromOccurrence,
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
            spaceId: spec.toOccurrence,
            kind: "stop",
            frame: toFrame,
            width: clearWidth,
            height: clearHeight,
          });
        }
      }

      const dir = spec.direction ?? "both";
      const sectionKind: "level" | "grade" = sillStep === 0 ? "level" : "grade";
      const forwardSection: IAutoMovieEnvironmentRouteGraph.ISection = {
        kind: sectionKind,
        points: [fromFrame.position, toFrame.position],
        spaceId: spec.fromOccurrence,
        surfaceId: null,
        width: clearWidth,
        height: clearHeight,
        availableStart: null,
      };
      const reverseSection: IAutoMovieEnvironmentRouteGraph.ISection = {
        kind: sectionKind,
        points: [toFrame.position, fromFrame.position],
        spaceId: spec.toOccurrence,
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
          sections: [reverseSection],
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

    return {
      graph: buildGraph
        ? {
            portals:
              extraPortals.length === 0
                ? basePortals
                : [...basePortals, ...extraPortals],
            links:
              dynamicLinks.length === 0
                ? baseLinks
                : [...baseLinks, ...dynamicLinks],
          }
        : EMPTY_GRAPH,
      outgoing: baseOutgoing,
      dynamicOutgoing,
      refusals,
    };
  }

  return {
    at(state: IEnvironmentLinkState): IJoinedRouteGraph {
      return evaluateEntries(preparedEntries, state, true);
    },
    routeAt({
      from,
      to,
      state,
      includeGlobalRefusals = false,
    }) {
      if (from === to && !includeGlobalRefusals) {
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
      const joined = evaluateEntries(entries, state, false);
      return routeJoinedSpaces({ joined, from, to });
    },
  };
}
