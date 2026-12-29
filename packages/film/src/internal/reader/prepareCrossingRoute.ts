import { AutoMovieGeometryEnvironment } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { prepareRidingPlaces } from "./prepareRidingPlaces";

interface IDemandedSlice {
  readonly spaces: readonly AutoMovieGeometryEnvironment.IJoinedSpaceOccurrence[];
  readonly links: readonly AutoMovieGeometryEnvironment.IJoinedLinkDeclaration[];
}

function qualifyPortal(occurrenceId: string, portalId: string): string {
  return `${occurrenceId}/${portalId}`;
}

/**
 * Prepare a Film cross-place crossing route evaluator over separately declared
 * spaces joined by moving ports and timed controls (#8813).
 *
 * Prepares static portal-component adjacency once per handle so unrelated
 * disconnected spaces and links never incur frame or control callbacks during
 * `cross`, while preserving declaration order of demanded links and refusals.
 *
 * Validates `[start, end)`, `breakpoints`, and `stepSeconds` via positive
 * acceptance so nonfinite or overflowed requests fail cleanly with zero
 * callbacks and no skipped interior subdivision.
 */
export function prepareCrossingRoute(
  props: prepareCrossingRoute.IProps,
): prepareCrossingRoute.IHandle {
  const { spaces, links, body } = props;

  // Build static portal-level adjacency once per handle (no global cache) so
  // disconnected components never incur per-instant graph copies or callbacks.
  const staticAdj: Map<string, string[]> = new Map();
  const portalOccurrence: Map<string, string> = new Map();

  function addUndirectedEdge(a: string, b: string): void {
    let listA: string[] | undefined = staticAdj.get(a);
    if (listA === undefined) {
      listA = [];
      staticAdj.set(a, listA);
    }
    listA.push(b);
    let listB: string[] | undefined = staticAdj.get(b);
    if (listB === undefined) {
      listB = [];
      staticAdj.set(b, listB);
    }
    listB.push(a);
  }

  for (const space of spaces) {
    for (const portal of space.graph.portals) {
      portalOccurrence.set(
        qualifyPortal(space.occurrenceId, portal.id),
        space.occurrenceId,
      );
    }
    for (const link of space.graph.links) {
      const fromId: string = qualifyPortal(space.occurrenceId, link.from);
      const toId: string = qualifyPortal(space.occurrenceId, link.to);
      if (!portalOccurrence.has(fromId)) {
        portalOccurrence.set(fromId, space.occurrenceId);
      }
      if (!portalOccurrence.has(toId)) {
        portalOccurrence.set(toId, space.occurrenceId);
      }
      addUndirectedEdge(fromId, toId);
    }
  }
  for (const spec of links) {
    const fromId: string = qualifyPortal(spec.fromOccurrence, spec.fromPortal);
    const toId: string = qualifyPortal(spec.toOccurrence, spec.toPortal);
    if (!portalOccurrence.has(fromId)) {
      portalOccurrence.set(fromId, spec.fromOccurrence);
    }
    if (!portalOccurrence.has(toId)) {
      portalOccurrence.set(toId, spec.toOccurrence);
    }
    addUndirectedEdge(fromId, toId);
  }

  const sliceCache: Map<string, IDemandedSlice> = new Map();
  function demandedSlice(from: string, to: string): IDemandedSlice {
    const key: string = `${from}\0${to}`;
    const cached: IDemandedSlice | undefined = sliceCache.get(key);
    if (cached !== undefined) return cached;

    const visitedPortals: Set<string> = new Set();
    const queue: string[] = [];
    for (const seed of [from, to]) {
      if (!visitedPortals.has(seed)) {
        visitedPortals.add(seed);
        queue.push(seed);
      }
    }
    for (let head: number = 0; head < queue.length; ++head) {
      const current: string = queue[head]!;
      const neighbors: string[] | undefined = staticAdj.get(current);
      if (neighbors === undefined) continue;
      for (const next of neighbors) {
        if (!visitedPortals.has(next)) {
          visitedPortals.add(next);
          queue.push(next);
        }
      }
    }

    const demandedOccurrences: Set<string> = new Set();
    for (const portalId of visitedPortals) {
      const occ: string | undefined = portalOccurrence.get(portalId);
      if (occ !== undefined) {
        demandedOccurrences.add(occ);
      }
    }
    // Preserve exact original declaration order for demanded spaces and links.
    const demandedSpaces: AutoMovieGeometryEnvironment.IJoinedSpaceOccurrence[] =
      [];
    for (const space of spaces) {
      if (demandedOccurrences.has(space.occurrenceId)) {
        demandedSpaces.push(space);
      }
    }
    const demandedLinks: AutoMovieGeometryEnvironment.IJoinedLinkDeclaration[] =
      [];
    for (const spec of links) {
      const fromId: string = qualifyPortal(
        spec.fromOccurrence,
        spec.fromPortal,
      );
      const toId: string = qualifyPortal(spec.toOccurrence, spec.toPortal);
      if (visitedPortals.has(fromId) || visitedPortals.has(toId)) {
        demandedLinks.push(spec);
      }
    }

    const slice: IDemandedSlice = {
      spaces: demandedSpaces,
      links: demandedLinks,
    };
    if (sliceCache.size < 64) {
      sliceCache.set(key, slice);
    }
    return slice;
  }

  function evaluateAt(
    slice: IDemandedSlice,
    from: string,
    to: string,
    second: number,
    side: AutoMovieCompilerSide | undefined,
    state: prepareCrossingRoute.ITimedState,
  ): {
    readonly answer: ReturnType<
      AutoMovieGeometryEnvironment.IJoinedRouteAnswer["route"]
    >;
    readonly linkRefusals: readonly AutoMovieGeometryEnvironment.IJoinedLinkRefusal[];
  } {
    const ridingTable: prepareRidingPlaces.IPosedTable | null =
      state.riding !== undefined ? state.riding.tableAt(second, side) : null;
    const joined: AutoMovieGeometryEnvironment.IJoinedRouteAnswer =
      AutoMovieGeometryEnvironment.joinEnvironmentLinks({
        spaces: slice.spaces,
        links: slice.links,
        state: {
          portFrame: (occurrenceId: string, portalId: string) => {
            if (state.riding !== undefined) {
              const rest = state.riding.restPortFrame(occurrenceId, portalId);
              if (rest !== undefined) {
                return ridingTable !== null
                  ? ridingTable.portFrame(occurrenceId, rest)
                  : rest;
              }
            }
            return state.portFrame?.(occurrenceId, portalId, second, side);
          },
          ...(state.controlValue === undefined
            ? {}
            : {
                controlValue: (name: string) =>
                  state.controlValue!(name, second, side),
              }),
        },
        ...(body === undefined ? {} : { body }),
      });
    return {
      answer: joined.route(from, to),
      linkRefusals: joined.refusals,
    };
  }

  return {
    cross(
      request: prepareCrossingRoute.ICrossRequest,
    ): prepareCrossingRoute.ICrossResult {
      const {
        from,
        to,
        interval,
        stepSeconds,
        breakpoints = [],
        state,
      } = request;
      const span: number = interval.end - interval.start;
      const rawSteps: number = span / stepSeconds;
      let validBreakpoints: boolean = true;
      for (const bp of breakpoints) {
        if (bp > -Infinity && bp < Infinity) continue;
        validBreakpoints = false;
        break;
      }

      // Positive acceptance: proceed only for finite nonempty [start, end), finite
      // breakpoints, finite positive step, and finite subdivision count; reject
      // NaN, nonpositive, or infinite inputs before invoking any state callback.
      if (
        interval.start > -Infinity &&
        interval.end < Infinity &&
        span > 0 &&
        span < Infinity &&
        stepSeconds > 0 &&
        stepSeconds < Infinity &&
        rawSteps > 0 &&
        rawSteps < Infinity &&
        validBreakpoints
      ) {
        const slice: IDemandedSlice = demandedSlice(from, to);

        // Build ordered evaluation instants covering the entire half-open interval
        // [start, end): start, every interior breakpoint, uniform interior steps,
        // and the left-limit at `end` (closing boundary of the half-open crossing).
        const instantSet: Map<number, AutoMovieCompilerSide | undefined> =
          new Map();
        instantSet.set(interval.start, "right");
        for (const bp of breakpoints) {
          if (bp > interval.start && bp < interval.end && !instantSet.has(bp)) {
            instantSet.set(bp, "right");
          }
        }
        const steps: number = Math.max(1, Math.ceil(rawSteps));
        for (let i: number = 1; i < steps; ++i) {
          const t: number = interval.start + (span * i) / steps;
          if (t > interval.start && t < interval.end && !instantSet.has(t)) {
            instantSet.set(t, undefined);
          }
        }
        const ordered: {
          readonly second: number;
          readonly side: AutoMovieCompilerSide | undefined;
        }[] = [...instantSet.entries()]
          .sort((a, b): number => a[0] - b[0])
          .map(([second, side]) => ({ second, side }));
        // Always check the left-limit at `end` so a link that closes or drifts out
        // of reach before the crossing completes is caught cleanly.
        ordered.push({ second: interval.end, side: "left" });

        const refusals: prepareCrossingRoute.ITimedRefusal[] = [];
        let bestPortals: readonly string[] | null = null;
        let bestConnectors: readonly string[] | null = null;
        let maxLength: number = 0;
        let totalEdgesRead: number = 0;
        let instantsEvaluated: number = 0;

        for (const { second, side } of ordered) {
          ++instantsEvaluated;
          const { answer, linkRefusals } = evaluateAt(
            slice,
            from,
            to,
            second,
            side,
            state,
          );
          totalEdgesRead += answer.edgesRead;
          if (!answer.reachable) {
            const reported: readonly AutoMovieGeometryEnvironment.IJoinedLinkRefusal[] =
              answer.refusals.length > 0 ? answer.refusals : linkRefusals;
            if (reported.length === 0) {
              refusals.push({
                atSecond: second,
                linkId: "",
                kind: "missing-port",
                measured: null,
                limit: null,
                message: `No path connects "${from}" to "${to}" at ${second} s.`,
              });
            } else {
              for (const r of reported) {
                refusals.push({
                  atSecond: second,
                  linkId: r.linkId,
                  kind: r.kind,
                  measured: r.measured,
                  limit: r.limit,
                  message: r.message,
                });
              }
            }
            continue;
          }
          if (bestPortals === null) {
            bestPortals = answer.portals;
            bestConnectors = answer.connectors;
          }
          if (answer.length > maxLength) maxLength = answer.length;
        }

        const admitted: boolean = refusals.length === 0 && bestPortals !== null;
        return {
          admitted,
          route: admitted
            ? {
                portals: bestPortals!,
                connectors: bestConnectors!,
                maxLength,
              }
            : null,
          instantsEvaluated,
          edgesRead: totalEdgesRead,
          refusals,
        };
      }

      return {
        admitted: false,
        route: null,
        instantsEvaluated: 0,
        edgesRead: 0,
        refusals: [
          {
            atSecond: interval.start,
            linkId: "",
            kind: "control",
            measured: span,
            limit: 0,
            message:
              "Crossing requires a finite nonempty half-open interval [start, end), finite breakpoints, and a positive finite step.",
          },
        ],
      };
    },
  };
}

export namespace prepareCrossingRoute {
  export interface IProps {
    readonly spaces: readonly AutoMovieGeometryEnvironment.IJoinedSpaceOccurrence[];
    readonly links: readonly AutoMovieGeometryEnvironment.IJoinedLinkDeclaration[];
    readonly body?: {
      readonly width: number;
      readonly height: number;
      readonly maxStepHeight?: number;
      readonly maxGap?: number;
    };
  }

  export interface ITimedState {
    readonly portFrame?: (
      occurrenceId: string,
      portalId: string,
      second: number,
      side: AutoMovieCompilerSide | undefined,
    ) => IAutoMovieRigidTransform | undefined;
    readonly riding?: {
      readonly tableAt: (
        second: number,
        side: AutoMovieCompilerSide | undefined,
      ) => prepareRidingPlaces.IPosedTable | null;
      readonly restPortFrame: (
        occurrenceId: string,
        portalId: string,
      ) => IAutoMovieRigidTransform | undefined;
    };
    readonly controlValue?: (
      name: string,
      second: number,
      side: AutoMovieCompilerSide | undefined,
    ) => number | undefined;
  }

  export interface ICrossRequest {
    readonly from: string;
    readonly to: string;
    readonly interval: { readonly start: number; readonly end: number };
    readonly stepSeconds: number;
    readonly breakpoints?: readonly number[];
    readonly state: ITimedState;
  }

  export interface ITimedRefusal
    extends AutoMovieGeometryEnvironment.IJoinedLinkRefusal {
    readonly atSecond: number;
  }

  export interface ICrossResult {
    readonly admitted: boolean;
    readonly route: {
      readonly portals: readonly string[];
      readonly connectors: readonly string[];
      readonly maxLength: number;
    } | null;
    readonly instantsEvaluated: number;
    readonly edgesRead: number;
    readonly refusals: readonly ITimedRefusal[];
  }

  export interface IHandle {
    cross(request: ICrossRequest): ICrossResult;
  }
}
