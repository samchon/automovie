import { AutoMovieGeometryEnvironment } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { prepareRidingPlaces } from "./prepareRidingPlaces";

/**
 * Prepare a Film cross-place crossing route evaluator over separately declared
 * spaces joined by moving ports and timed controls (#8813).
 *
 * Delegates static portal qualification, internal link indexing, component
 * demand filtering, and exact inclusive binary64 limits once to Geometry's
 * `AutoMovieGeometryEnvironment.prepareJoinedEnvironmentLinks`, so unrelated
 * disconnected spaces and links never incur frame or control callbacks during
 * `cross`.
 *
 * Validates `[start, end)`, `breakpoints`, and `stepSeconds` via positive
 * acceptance so nonfinite or overflowed requests fail cleanly with zero
 * callbacks and no skipped interior subdivision. Consumes forwarded
 * Compiler/Kinematics three-valued continuous verdicts (`open`, `undecided`,
 * `refused`) with ordered findings; discrete sampling alone never sets
 * `continuousCertified: true`.
 */
export function prepareCrossingRoute(
  props: prepareCrossingRoute.IProps,
): prepareCrossingRoute.IHandle {
  const { spaces, links, body } = props;
  const prepared: AutoMovieGeometryEnvironment.IPreparedJoinedEnvironmentLinks =
    AutoMovieGeometryEnvironment.prepareJoinedEnvironmentLinks({
      spaces,
      links,
      ...(body === undefined ? {} : { body }),
    });
  const order = new Map(links.map(({ id }, index) => [id, index] as const));
  const singleLink = links.length === 1;

  function evaluateAt(
    from: string,
    to: string,
    second: number,
    side: AutoMovieCompilerSide | undefined,
    state: prepareCrossingRoute.ITimedState,
  ): AutoMovieGeometryEnvironment.IJoinedRouteGraph {
    const riding = state.riding;
    const ridingTable: prepareRidingPlaces.IPosedTable | null =
      riding !== undefined ? riding.tableAt(second, side) : null;
    return prepared.graphAt({
      from,
      to,
      state: {
        portFrame: (occurrenceId: string, portalId: string) => {
          if (riding !== undefined) {
            const rest = riding.restPortFrame(occurrenceId, portalId);
            if (rest !== undefined) {
              return ridingTable !== null
                ? ridingTable.portFrame(occurrenceId, rest)
                : rest;
            }
          }
          return state.portFrame?.(occurrenceId, portalId, second, side);
        },
        controlValue: (name: string) => state.controlValue?.(name, second, side),
      },
    });
  }

  return {
    portalId: (occurrenceId, portalId) => prepared.portalId(occurrenceId, portalId),
    cross(
      request: prepareCrossingRoute.ICrossRequest,
    ): prepareCrossingRoute.ICrossResult {
      const {
        from,
        to,
        interval,
        stepSeconds,
        breakpoints = [],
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
        Math.max(1, Math.ceil(rawSteps)) + 2 * breakpoints.length < 0xffff_ffff &&
        validBreakpoints
      ) {
        const ambiguous = prepared.isAmbiguousPortalId(from) ? from
          : prepared.isAmbiguousPortalId(to) ? to : undefined;
        if (ambiguous !== undefined)
          return {
            admitted: false,
            verdict: "refused",
            continuousCertified: false,
            route: null,
            instantsEvaluated: 0,
            edgesRead: 0,
            refusals: [{
              atSecond: interval.start,
              linkId: "",
              kind: "missing-port",
              measured: null,
              limit: null,
              message: `Ambiguous portal "${ambiguous}". Resolve the occurrence and portal with portalId.`,
            }],
          };
        const state = request.state;
        const steps = Math.max(1, Math.ceil(rawSteps));
        const cuts = [...new Set(breakpoints.filter((t) => t > interval.start && t < interval.end))]
          .sort((a, b) => a - b);
        // Merge the grid with authored discontinuities. Both limits matter at
        // an interior cut. The opening and closing have only one owner each.
        function* instants(): Generator<readonly [number, AutoMovieCompilerSide | undefined]> {
          yield [interval.start, "right"];
          let previous = interval.start;
          let cut = 0;
          for (let i = 1; i <= steps; ++i) {
            const product = span * i;
            const t = i === steps ? interval.end : interval.start +
              (product < Infinity ? product / steps : span * (i / steps));
            while (cut < cuts.length && cuts[cut]! <= t) {
              previous = cuts[cut++]!;
              yield [previous, "left"];
              yield [previous, "right"];
            }
            if (t > previous && t < interval.end) {
              yield [t, undefined];
              previous = t;
            }
          }
          yield [interval.end, "left"];
        }

        const refusals: prepareCrossingRoute.ITimedRefusal[] = [];
        type Edge = IAutoMovieEnvironmentRouteGraph.ILink;
        // Unchanged distances need no per-instant history.
        type Change = { readonly index: number; readonly second: number; readonly length: number };
        const histories = new Map<Edge, Change[]>();
        const common = new Map<string, Edge[]>();
        let singleCrossing = false;
        let first: AutoMovieGeometryEnvironment.IJoinedRouteGraph | undefined;
        let bestPortals: readonly string[] | null = null;
        let bestConnectors: readonly string[] | null = null;
        let maxLength = 0;
        let totalEdgesRead = 0;
        let instantsEvaluated = 0;
        let lostAt: number | undefined;
        let path: ReturnType<typeof AutoMovieGeometryEnvironment.routeJoinedSpaces> | undefined;
        function route(joined: AutoMovieGeometryEnvironment.IJoinedRouteGraph) {
          const answer = AutoMovieGeometryEnvironment.routeJoinedSpaces({ joined, from, to });
          totalEdgesRead += answer.edgesRead;
          return answer;
        }

        for (const [second, side] of instants()) {
          ++instantsEvaluated;
          const joined = evaluateAt(from, to, second, side, state);
          let answer: ReturnType<typeof route>;
          if (!first) {
            first = joined;
            for (const [origin, edges] of joined.dynamicOutgoing ?? [])
              common.set(origin, [...edges]);
            // A settled path visits each portal once. With one origin or
            // one bidirectional link it can include at most one moving leg.
            singleCrossing = common.size === 1 || singleLink;
            answer = route(joined);
            path = answer;
          } else if (refusals.length || lostAt !== undefined || from === to) {
            answer = route(joined);
          } else {
            // Static adjacency is shared. A path survives until a directed
            // edge disappears. Search again only when the intersection shrinks.
            let changed = false;
            for (const [origin, edges] of common) {
              const next = joined.dynamicOutgoing?.get(origin);
              const only = next?.[0];
              const current = next && next.length > 1
                ? new Map(next.map((edge) => [edge.connectorId, edge] as const))
                : undefined;
              let count = 0;
              for (const edge of edges) {
                const candidate = current ? current.get(edge.connectorId)
                  : only?.connectorId === edge.connectorId ? only : undefined;
                if (candidate && candidate.to === edge.to) {
                  edges[count++] = edge;
                  const history = histories.get(edge);
                  const previous = history?.at(-1)?.length ?? edge.length;
                  if (singleCrossing ? candidate.length > previous : candidate.length !== previous) {
                    const change = { index: instantsEvaluated - 1, second, length: candidate.length };
                    if (history && singleCrossing) history[0] = change;
                    else if (history) history.push(change);
                    else histories.set(edge, [change]);
                  }
                } else {
                  histories.delete(edge);
                  changed = true;
                }
              }
              if (count === 0) common.delete(origin);
              else edges.length = count;
            }
            if (!changed) continue;
            // Only the adjacency survives the intersection. The first
            // instant's link refusals are not findings about this route.
            path = route({ ...first, dynamicOutgoing: common, refusals: [] });
            if (path.reachable) continue;
            lostAt = second;
            // Keep the ordinary ordered refusals if an instant is disconnected.
            answer = route(joined);
          }
          if (!answer.reachable) {
            if (answer.refusals.length === 0) {
              refusals.push({
                atSecond: second,
                linkId: "",
                kind: "missing-port",
                measured: null,
                limit: null,
                message: `No path connects "${from}" to "${to}" at ${second} s.`,
              });
            } else {
              for (const r of answer.refusals) {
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
          }
        }

        const traversedInterSpaceLinks: string[] = [];
        if (first && path && !refusals.length) {
          if (!path.reachable) {
            const atSecond = lostAt ?? interval.start;
            const overflow = path.refusals.find((row) => row.kind === "length");
            refusals.push(overflow ? { ...overflow, atSecond } : {
              atSecond, linkId: "", kind: "missing-port",
              measured: null, limit: null,
              message: "No single route remains available throughout the crossing.",
            });
          } else {
            bestPortals = path.portals;
            bestConnectors = path.connectors;
            const legs = path.connectors.map((id, index) => {
              const origin = path!.portals[index]!;
              const target = path!.portals[index + 1]!;
              const matches = (edge: Edge): boolean => edge.connectorId === id && edge.to === target;
              const dynamic = common.get(origin)?.find(matches);
              if (dynamic) traversedInterSpaceLinks.push(id);
              const edge = dynamic ?? first!.outgoing.get(origin)!.find(matches)!;
              return { length: edge.length, changes: histories.get(edge), cursor: 0 };
            });
            // Sum in traversal order only at instants where a distance changes.
            maxLength = path.length;
            // The index distinguishes both sides of a cut. Keep its real
            // clock too, since added breakpoints need not lie on the grid.
            let next: Change | undefined;
            for (const leg of legs) {
              const change = leg.changes?.[0];
              if (change && (!next || change.index < next.index)) next = change;
            }
            while (next) {
              const instant: Change = next;
              next = undefined;
              let length = 0;
              for (const leg of legs) {
                const change = leg.changes?.[leg.cursor];
                if (change?.index === instant.index) {
                  leg.length = change.length;
                  ++leg.cursor;
                }
                length += leg.length;
                const following = leg.changes?.[leg.cursor];
                if (following && (!next || following.index < next.index)) next = following;
              }
              // Individually representable leg lengths can overflow in sum.
              if (length === Infinity) {
                refusals.push({
                  atSecond: instant.second, linkId: "", kind: "length",
                  measured: null, limit: Number.MAX_VALUE,
                  message: `Travel from ${from} to ${to} exceeds the representable length.`,
                });
                break;
              }
              maxLength = Math.max(maxLength, length);
            }
            if (!refusals.length) traversedInterSpaceLinks.sort((a, b) => order.get(a)! - order.get(b)!);
          }
        }

        let continuousRefused: boolean = false;
        let continuousUndecided: boolean = false;
        const proof = !refusals.length && traversedInterSpaceLinks.length ? state.continuousVerdict : undefined;
        let allContinuouslyOpen: boolean = traversedInterSpaceLinks.length === 0 || proof !== undefined;
        if (proof !== undefined) {
          for (const linkId of traversedInterSpaceLinks) {
            const verdictEntry:
              | prepareCrossingRoute.ILinkContinuousVerdict
              | undefined = proof.call(state, linkId, interval);
            if (verdictEntry === undefined) {
              allContinuouslyOpen = false;
              continue;
            }
            const verdict = verdictEntry?.verdict;
            if (verdict === "open") continue;
            allContinuouslyOpen = false;
            if (verdict === "refused") {
              continuousRefused = true;
              refusals.push({
                atSecond: verdictEntry.bracket?.[0] ?? interval.start,
                linkId,
                kind: verdictEntry.kind ?? "reach",
                measured: verdictEntry.measured ?? null,
                limit: verdictEntry.limit ?? null,
                message:
                  verdictEntry.message ??
                  `Continuous verdict refused link "${linkId}" over [${interval.start}, ${interval.end}).`,
              });
            } else if (verdict === "undecided") {
              continuousUndecided = true;
              refusals.push({
                atSecond: verdictEntry.bracket?.[0] ?? interval.start,
                linkId,
                kind: verdictEntry.kind ?? "control",
                measured: verdictEntry.measured ?? null,
                limit: verdictEntry.limit ?? null,
                message:
                  verdictEntry.message ??
                  `Continuous verdict undecided for link "${linkId}" over [${interval.start}, ${interval.end}).`,
              });
            } else {
              continuousUndecided = true;
              refusals.push({
                atSecond: interval.start,
                linkId,
                kind: "control",
                measured: null,
                limit: null,
                message: `Invalid continuous verdict for link "${linkId}".`,
              });
            }
          }
        }

        if (
          continuousRefused ||
          (refusals.length > 0 && !continuousUndecided) ||
          bestPortals === null
        ) {
          return {
            admitted: false,
            verdict: "refused",
            continuousCertified: false,
            route: null,
            instantsEvaluated,
            edgesRead: totalEdgesRead,
            refusals,
          };
        }
        if (continuousUndecided) {
          return {
            admitted: false,
            verdict: "undecided",
            continuousCertified: false,
            route: null,
            instantsEvaluated,
            edgesRead: totalEdgesRead,
            refusals,
          };
        }

        const continuousCertified: boolean = allContinuouslyOpen;
        return {
          admitted: true,
          verdict: continuousCertified ? "open" : "undecided",
          continuousCertified,
          route: {
            portals: bestPortals,
            connectors: bestConnectors!,
            maxLength,
          },
          instantsEvaluated,
          edgesRead: totalEdgesRead,
          refusals,
        };
      }

      return {
        admitted: false,
        verdict: "refused",
        continuousCertified: false,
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
  export type CrossingVerdict = "open" | "undecided" | "refused";

  export interface ILinkContinuousVerdict {
    readonly verdict: CrossingVerdict;
    readonly bracket?: readonly [number, number];
    readonly kind?: Exclude<AutoMovieGeometryEnvironment.IJoinedLinkRefusal["kind"], "length">;
    readonly measured?: number | null;
    readonly limit?: number | null;
    readonly message?: string;
  }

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
    readonly continuousVerdict?: (
      linkId: string,
      interval: { readonly start: number; readonly end: number },
    ) => ILinkContinuousVerdict | undefined;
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
    readonly verdict: CrossingVerdict;
    readonly continuousCertified: boolean;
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
    /** Resolve a declared literal pair in this preparation, independently of its current availability. */
    readonly portalId: (occurrenceId: string, portalId: string) => string | undefined;
    cross(request: ICrossRequest): ICrossResult;
  }
}
