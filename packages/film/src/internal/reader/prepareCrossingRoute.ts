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
 * Consumes `AutoMovieGeometryEnvironment.joinEnvironmentLinks` across every
 * instant of a half-open crossing interval `[start, end)` — including exact
 * control/motion breakpoints and interior samples — so a crossing is admitted
 * only when reach, sill, gap, width, height, direction, and control windows
 * hold for the ENTIRE crossing rather than only at `start`.
 *
 * When `state.riding` is supplied, reads each riding space's port frames from
 * one shared `prepareRidingPlaces.IPosedTable` per instant without recomposing
 * riding links per portal. Static space occurrences and link declarations are
 * prepared once per handle and reused across all crossing queries with zero
 * global caches.
 */
export function prepareCrossingRoute(
  props: prepareCrossingRoute.IProps,
): prepareCrossingRoute.IHandle {
  const { spaces, links, body } = props;

  function evaluateAt(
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
        spaces,
        links,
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
      if (
        interval.end <= interval.start ||
        // Reject nonpositive or infinite sampling steps before subdividing the crossing interval.
        stepSeconds <= 0 ||
        stepSeconds === Infinity
      ) {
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
              measured: interval.end - interval.start,
              limit: 0,
              message:
                "Crossing requires a nonempty half-open interval [start, end) and positive finite step.",
            },
          ],
        };
      }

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
      const span: number = interval.end - interval.start;
      const steps: number = Math.max(1, Math.ceil(span / stepSeconds));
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
