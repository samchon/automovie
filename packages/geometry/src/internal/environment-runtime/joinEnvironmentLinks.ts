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

const EPS: number = 1e-12;
const DEFAULT_LINK_WIDTH: number = 1;

/**
 * Join route graphs of separately declared used space occurrences at one instant (#8813).
 *
 * Every occurrence qualifies its own portals (`occurrenceId/portalId`) so two occurrences
 * of the same space declaration never share a link. Inter-space links are admitted only
 * when reach (inclusive), control range (inclusive), sill, horizontal gap, width, height,
 * and direction all hold at the asked instant.
 */
export function joinEnvironmentLinks(props: {
  readonly spaces: readonly IEnvironmentSpaceGraph[];
  readonly links: readonly IInterSpaceLinkSpec[];
  readonly state: IEnvironmentLinkState;
  readonly body?: IJoinedRouteBody;
}): IJoinedRouteGraph {
  const portals: IAutoMovieEnvironmentRouteGraph.IPortal[] = [];
  const activeLinks: IAutoMovieEnvironmentRouteGraph.ILink[] = [];
  const outgoing = new Map<string, IAutoMovieEnvironmentRouteGraph.ILink[]>();
  const refusals: IJoinedLinkRefusal[] = [];
  const portalById = new Map<string, IAutoMovieEnvironmentRouteGraph.IPortal>();

  const pushEdge = (edge: IAutoMovieEnvironmentRouteGraph.ILink): void => {
    activeLinks.push(edge);
    const list = outgoing.get(edge.from);
    if (list) list.push(edge);
    else outgoing.set(edge.from, [edge]);
  };

  const qualify = (occurrenceId: string, id: string): string =>
    `${occurrenceId}/${id}`;

  // 1. Copy each space occurrence's own portals and internal links under its unique occurrenceId.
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
      portals.push(mapped);
      portalById.set(qid, mapped);
    }
    for (const link of space.graph.links) {
      const mapped: IAutoMovieEnvironmentRouteGraph.ILink = {
        ...link,
        connectorId: qualify(space.occurrenceId, link.connectorId),
        from: qualify(space.occurrenceId, link.from),
        to: qualify(space.occurrenceId, link.to),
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
      pushEdge(mapped);
    }
  }

  // 2. Evaluate each declared inter-space link at this instant.
  for (const spec of props.links) {
    const fromId: string = qualify(spec.fromOccurrence, spec.fromPortal);
    const toId: string = qualify(spec.toOccurrence, spec.toPortal);
    const fromPortal = portalById.get(fromId);
    const toPortal = portalById.get(toId);
    const fromFrame: IAutoMovieRigidTransform | undefined =
      props.state.portFrame(spec.fromOccurrence, spec.fromPortal) ??
      fromPortal?.frame;
    const toFrame: IAutoMovieRigidTransform | undefined =
      props.state.portFrame(spec.toOccurrence, spec.toPortal) ??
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

    // Reach check (equality holds).
    if (spec.reach !== undefined && dist3 > spec.reach + EPS) {
      refusals.push({
        linkId: spec.id,
        kind: "reach",
        measured: dist3,
        limit: spec.reach,
        message: `Link "${spec.id}" ports are ${dist3} m apart, exceeding reach ${spec.reach} m`,
      });
      continue;
    }

    // Control range check (inclusive at limits).
    if (spec.control !== undefined) {
      const value: number | undefined = props.state.controlValue?.(spec.control.name);
      if (
        value === undefined ||
        value < spec.control.min - EPS ||
        value > spec.control.max + EPS
      ) {
        refusals.push({
          linkId: spec.id,
          kind: "control",
          measured: value ?? null,
          limit: spec.control.max,
          message: `Link "${spec.id}" control "${spec.control.name}" value ${value ?? "undefined"} lies outside [${spec.control.min}, ${spec.control.max}]`,
        });
        continue;
      }
    }

    // Physical body limits: width, height, sill, and horizontal gap.
    // Reconcile the published link width before admission so an unstated portal/link width
    // is tested against the same 1 m clearance that synthesized portals and sections publish.
    const portalWidth: number | undefined =
      fromPortal?.width !== undefined && toPortal?.width !== undefined
        ? Math.min(fromPortal.width, toPortal.width)
        : (fromPortal?.width ?? toPortal?.width);
    const clearWidth: number = spec.width ?? portalWidth ?? DEFAULT_LINK_WIDTH;
    const clearHeight: number | null =
      spec.height !== undefined
        ? spec.height
        : minNullable(fromPortal?.height ?? null, toPortal?.height ?? null);

    let blockedByBody: boolean = false;
    if (props.body) {
      if (clearWidth < props.body.width - EPS) {
        refusals.push({
          linkId: spec.id,
          kind: "width",
          measured: clearWidth,
          limit: props.body.width,
          message: `Link "${spec.id}" width ${clearWidth} m is below body width ${props.body.width} m`,
        });
        blockedByBody = true;
      }
      if (clearHeight !== null && clearHeight < props.body.height - EPS) {
        refusals.push({
          linkId: spec.id,
          kind: "height",
          measured: clearHeight,
          limit: props.body.height,
          message: `Link "${spec.id}" height ${clearHeight} m is below body height ${props.body.height} m`,
        });
        blockedByBody = true;
      }
      if (
        props.body.maxStepHeight !== undefined &&
        sillStep > props.body.maxStepHeight + EPS
      ) {
        refusals.push({
          linkId: spec.id,
          kind: "sill",
          measured: sillStep,
          limit: props.body.maxStepHeight,
          message: `Link "${spec.id}" sill ${sillStep} m exceeds body step limit ${props.body.maxStepHeight} m`,
        });
        blockedByBody = true;
      }
      if (
        props.body.maxGap !== undefined &&
        horizGap > props.body.maxGap + EPS
      ) {
        refusals.push({
          linkId: spec.id,
          kind: "gap",
          measured: horizGap,
          limit: props.body.maxGap,
          message: `Link "${spec.id}" gap ${horizGap} m exceeds body gap limit ${props.body.maxGap} m`,
        });
        blockedByBody = true;
      }
    }
    if (blockedByBody) continue;

    // Ensure both endpoints exist as portals if a moving part port had no static portal entry.
    if (!fromPortal) {
      const p: IAutoMovieEnvironmentRouteGraph.IPortal = {
        id: fromId,
        spaceId: spec.fromOccurrence,
        kind: "stop",
        frame: fromFrame,
        width: clearWidth,
        height: clearHeight,
      };
      portals.push(p);
      portalById.set(fromId, p);
    }
    if (!toPortal) {
      const p: IAutoMovieEnvironmentRouteGraph.IPortal = {
        id: toId,
        spaceId: spec.toOccurrence,
        kind: "stop",
        frame: toFrame,
        width: clearWidth,
        height: clearHeight,
      };
      portals.push(p);
      portalById.set(toId, p);
    }

    const dir = spec.direction ?? "both";
    const sectionWidth: number = clearWidth;
    const forwardSection: IAutoMovieEnvironmentRouteGraph.ISection = {
      kind: sillStep <= EPS ? "level" : "grade",
      points: [fromFrame.position, toFrame.position],
      spaceId: spec.fromOccurrence,
      surfaceId: null,
      width: sectionWidth,
      height: clearHeight,
      availableStart: null,
    };
    const reverseSection: IAutoMovieEnvironmentRouteGraph.ISection = {
      kind: sillStep <= EPS ? "level" : "grade",
      points: [toFrame.position, fromFrame.position],
      spaceId: spec.toOccurrence,
      surfaceId: null,
      width: sectionWidth,
      height: clearHeight,
      availableStart: null,
    };

    if (dir !== "to-from") {
      pushEdge({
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
      pushEdge({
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
    graph: { portals, links: activeLinks },
    outgoing,
    refusals,
  };
}

function minNullable(a: number | null, b: number | null): number | null {
  if (a === null) return b;
  if (b === null) return a;
  return a < b ? a : b;
}
