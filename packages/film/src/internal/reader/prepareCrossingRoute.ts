import { AutoMovieGeometryEnvironment } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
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

  function evaluateAt(
    from: string,
    to: string,
    second: number,
    side: AutoMovieCompilerSide | undefined,
    state: prepareCrossingRoute.ITimedState,
  ): AutoMovieGeometryEnvironment.IJoinedRouteResult {
    const ridingTable: prepareRidingPlaces.IPosedTable | null =
      state.riding !== undefined ? state.riding.tableAt(second, side) : null;
    return prepared.routeAt({
      from,
      to,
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
    });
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
          const answer: AutoMovieGeometryEnvironment.IJoinedRouteResult =
            evaluateAt(from, to, second, side, state);
          totalEdgesRead += answer.edgesRead;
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
            continue;
          }
          if (bestPortals === null) {
            bestPortals = answer.portals;
            bestConnectors = answer.connectors;
          }
          if (answer.length > maxLength) maxLength = answer.length;
        }

        // Evaluate forwarded Compiler/Kinematics continuous verdicts on demanded
        // traversed inter-space links in exact declaration order.
        const traversedInterSpaceLinks: string[] = [];
        if (bestConnectors !== null) {
          const usedSet: Set<string> = new Set(bestConnectors);
          for (const spec of links) {
            if (usedSet.has(spec.id)) traversedInterSpaceLinks.push(spec.id);
          }
        }

        let continuousRefused: boolean = false;
        let continuousUndecided: boolean = false;
        let allContinuouslyOpen: boolean =
          traversedInterSpaceLinks.length === 0 ||
          state.continuousVerdict !== undefined;

        if (
          refusals.length === 0 &&
          bestPortals !== null &&
          state.continuousVerdict !== undefined
        ) {
          for (const linkId of traversedInterSpaceLinks) {
            const verdictEntry:
              | prepareCrossingRoute.ILinkContinuousVerdict
              | undefined = state.continuousVerdict(linkId, interval);
            if (verdictEntry === undefined) {
              allContinuouslyOpen = false;
              continue;
            }
            if (verdictEntry.verdict === "refused") {
              continuousRefused = true;
              allContinuouslyOpen = false;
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
            } else if (verdictEntry.verdict === "undecided") {
              continuousUndecided = true;
              allContinuouslyOpen = false;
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
    readonly kind?: AutoMovieGeometryEnvironment.IJoinedLinkRefusal["kind"];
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
    cross(request: ICrossRequest): ICrossResult;
  }
}
