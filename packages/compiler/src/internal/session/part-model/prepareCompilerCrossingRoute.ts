import { AutoMovieFilmPresentation } from "@automovie/film";
import type {
  IAutoMovieError,
  IAutoMovieMotionInterval,
  IAutoMoviePartPlay,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import {
  AutoMoviePhysicsClearancePreparing,
  AutoMoviePhysicsClearanceProof,
} from "@automovie/physics";

import type { IPlayedOpening } from "./IPlayedOpening";
import type { IPlayedOpenings } from "./IPlayedOpenings";
import { evaluateOpeningWindow } from "./evaluateOpeningWindow";
import { measurePartClearancePieces } from "./measurePartClearancePieces";

type FilmCrossingHandle = ReturnType<
  typeof AutoMovieFilmPresentation.prepareCrossingRoute
>;
type FilmCrossingProps = Parameters<
  typeof AutoMovieFilmPresentation.prepareCrossingRoute
>[0];
type FilmCrossRequest = Parameters<FilmCrossingHandle["cross"]>[0];
type FilmCrossResult = ReturnType<FilmCrossingHandle["cross"]>;
type FilmContinuousVerdict = NonNullable<
  ReturnType<NonNullable<FilmCrossRequest["state"]["continuousVerdict"]>>
>;

/**
 * Compiler crossing-route bridge binding ONLY demanded openings, preserving ordered
 * global and per-link findings, and forwarding continuous three-valued verdicts
 * (`open` / `undecided` / `refused`) to Film (`#8813`).
 *
 * Undemanded or disconnected links incur zero opening binds and zero Physics proofs.
 * Demanded link evaluations cache within this handle across repeat queries over the
 * same `(linkId, start, end, crossingSeconds)`.
 */
export function prepareCompilerCrossingRoute(
  props: prepareCompilerCrossingRoute.IProps,
): prepareCompilerCrossingRoute.IHandle {
  const { spaces, links, body, openings = {}, globalFindings = [] } = props;
  const filmHandle: FilmCrossingHandle =
    AutoMovieFilmPresentation.prepareCrossingRoute({
      spaces,
      links,
      ...(body !== undefined ? { body } : {}),
    });

  // Lazily initialized shared Physics preparers and per-link verdict cache (handle-scoped, no global state).
  const bodyIndexCache: WeakMap<
    IAutoMovieStagedMotion,
    ReadonlyMap<string, number>
  > = new WeakMap();
  let prepareSolids:
    | ReturnType<typeof AutoMoviePhysicsClearancePreparing.prepareSelections>
    | undefined;
  let prepareProof:
    | ReturnType<typeof AutoMoviePhysicsClearanceProof.prepare>
    | undefined;

  const verdictCache: Map<string, ICachedLinkVerdict> = new Map();

  function evaluateBinding(
    linkId: string,
    binding: prepareCompilerCrossingRoute.IOpeningBinding,
    interval: IAutoMovieMotionInterval,
    crossingSeconds: number,
  ): ICachedLinkVerdict {
    const cacheKey: string = `${linkId}\0${interval.start}\0${interval.end}\0${crossingSeconds}`;
    const cached: ICachedLinkVerdict | undefined = verdictCache.get(cacheKey);
    if (cached !== undefined) return cached;

    let openSpans: readonly IAutoMovieMotionInterval[] | undefined =
      binding.open;
    let blockedSpans: readonly IAutoMovieMotionInterval[] = [];
    let undecidedSpans: readonly IAutoMovieMotionInterval[] = [];
    const findings: IAutoMovieError[] = [...(binding.findings ?? [])];

    if (binding.type === "clearance") {
      let numbers = bodyIndexCache.get(binding.motion);
      if (numbers === undefined) {
        numbers = new Map(binding.motion.bodies.map(({ id }, i) => [id, i]));
        bodyIndexCache.set(binding.motion, numbers);
      }
      const input: IAutoMoviePartPlay.IClearanceInput = {
        path: binding.path,
        bodies: binding.bodies,
        from: interval.start,
        to: interval.end,
        gap: binding.gap,
      };
      const pieces = measurePartClearancePieces({
        motion: binding.motion,
        openings: binding.openings,
        numbers,
        getPrepareSolids: () =>
          (prepareSolids ??=
            AutoMoviePhysicsClearancePreparing.prepareSelections()),
        getPrepareProof: () =>
          (prepareProof ??= AutoMoviePhysicsClearanceProof.prepare()),
        input,
      });
      if (pieces.errors.length > 0) findings.push(...pieces.errors);
      if (!pieces.admitted) {
        const refusedResult: ICachedLinkVerdict = {
          window: {
            verdict: "refused",
            longestCertain: 0,
            longestPossible: 0,
            certainWindows: [],
            possibleWindows: [],
            earliest: null,
          },
          filmVerdict: {
            verdict: "refused",
            bracket: [interval.start, interval.end],
            kind: "missing-port",
            measured: null,
            limit: binding.gap,
            message:
              pieces.errors[0]?.reason ??
              `Opening "${binding.path.join("/")}" could not be admitted for link "${linkId}".`,
          },
          findings,
          boundCount: 1,
        };
        verdictCache.set(cacheKey, refusedResult);
        return refusedResult;
      }
      blockedSpans = pieces.blocked;
      undecidedSpans = pieces.undecided;
    } else {
      const resolved = binding.resolve(interval);
      if (resolved.open !== undefined) openSpans = resolved.open;
      blockedSpans = resolved.blocked ?? [];
      undecidedSpans = resolved.undecided ?? [];
      if (resolved.findings !== undefined && resolved.findings.length > 0) {
        findings.push(...resolved.findings);
      }
    }

    const window = evaluateOpeningWindow({
      domain: interval,
      crossingSeconds,
      ...(openSpans !== undefined ? { open: openSpans } : {}),
      blocked: blockedSpans,
      undecided: undecidedSpans,
    });
    const filmVerdict: FilmContinuousVerdict = {
      verdict: window.verdict,
      ...(window.bracket !== undefined ? { bracket: window.bracket } : {}),
      ...(window.verdict !== "open"
        ? {
            kind: window.verdict === "undecided" ? "control" : "reach",
            measured:
              window.verdict === "undecided"
                ? window.longestCertain
                : window.longestPossible,
            limit: crossingSeconds,
            message:
              window.verdict === "undecided"
                ? `Link "${linkId}" crossing duration ${crossingSeconds} s lies between certain (${window.longestCertain} s) and possible (${window.longestPossible} s) windows.`
                : `Link "${linkId}" requires ${crossingSeconds} s, exceeding maximum possible window ${window.longestPossible} s.`,
          }
        : {}),
    };

    const entry: ICachedLinkVerdict = {
      window,
      filmVerdict,
      findings,
      boundCount: 1,
    };
    verdictCache.set(cacheKey, entry);
    return entry;
  }

  return {
    cross(
      request: prepareCompilerCrossingRoute.ICrossRequest,
    ): prepareCompilerCrossingRoute.ICrossResult {
      const demandedLinks: string[] = [];
      const windowsByLink: Record<string, evaluateOpeningWindow.IResult> = {};
      const linkFindings: IAutoMovieError[] = [];
      let openingsBoundThisCall: number = 0;

      const callerVerdict = request.state.continuousVerdict;
      const result: FilmCrossResult = filmHandle.cross({
        ...request,
        state: {
          ...request.state,
          continuousVerdict: (linkId, interval) => {
            const binding = Object.hasOwn(openings, linkId)
              ? openings[linkId]
              : undefined;
            if (binding === undefined) {
              return callerVerdict?.(linkId, interval);
            }
            const crossingSeconds: number =
              request.crossingSeconds ??
              binding.crossingSeconds ??
              interval.end - interval.start;
            const cacheKey: string = `${linkId}\0${interval.start}\0${interval.end}\0${crossingSeconds}`;
            const wasCached: boolean = verdictCache.has(cacheKey);
            const evaluated = evaluateBinding(
              linkId,
              binding,
              interval,
              crossingSeconds,
            );
            if (!wasCached) openingsBoundThisCall += evaluated.boundCount;
            demandedLinks.push(linkId);
            windowsByLink[linkId] = evaluated.window;
            if (evaluated.findings.length > 0) {
              linkFindings.push(...evaluated.findings);
            }
            return evaluated.filmVerdict;
          },
        },
      });

      return {
        ...result,
        findings: [...globalFindings, ...linkFindings],
        demandedLinks,
        openingsBound: openingsBoundThisCall,
        windowsByLink,
      };
    },
  };
}

export namespace prepareCompilerCrossingRoute {
  /** Opening clearance binding driven by a real staged motion and Compiler `playedOpenings`. */
  export interface IClearanceBinding {
    readonly type: "clearance";
    readonly motion: IAutoMovieStagedMotion;
    readonly openings: ReadonlyMap<string, IPlayedOpening> | IPlayedOpenings;
    readonly path: readonly string[];
    readonly bodies: readonly string[];
    readonly gap: number;
    readonly open?: readonly IAutoMovieMotionInterval[];
    readonly crossingSeconds?: number;
    readonly findings?: readonly IAutoMovieError[];
  }

  /** Lazy opening-piece binding invoked only when a link is actually demanded on a route. */
  export interface IPiecesBinding {
    readonly type: "pieces";
    readonly open?: readonly IAutoMovieMotionInterval[];
    readonly crossingSeconds?: number;
    readonly findings?: readonly IAutoMovieError[];
    readonly resolve: (interval: IAutoMovieMotionInterval) => {
      readonly open?: readonly IAutoMovieMotionInterval[];
      readonly blocked?: readonly IAutoMovieMotionInterval[];
      readonly undecided?: readonly IAutoMovieMotionInterval[];
      readonly findings?: readonly IAutoMovieError[];
    };
  }

  export type IOpeningBinding = IClearanceBinding | IPiecesBinding;

  export interface IProps extends FilmCrossingProps {
    readonly openings?: Readonly<Record<string, IOpeningBinding>>;
    readonly globalFindings?: readonly IAutoMovieError[];
  }

  export interface ICrossRequest extends FilmCrossRequest {
    /** Required continuous traversal duration in seconds; defaults to binding or interval length. */
    readonly crossingSeconds?: number;
  }

  export interface ICrossResult extends FilmCrossResult {
    /** Required global findings followed by demanded link findings in traversal/declaration order. */
    readonly findings: readonly IAutoMovieError[];

    /** Inter-space link ids whose opening bindings were actually demanded during this crossing. */
    readonly demandedLinks: readonly string[];

    /** Number of uncached opening bindings evaluated during this crossing call. */
    readonly openingsBound: number;

    /** Continuous window summaries (`longestCertain`, `longestPossible`, `verdict`) per demanded link. */
    readonly windowsByLink: Readonly<
      Record<string, evaluateOpeningWindow.IResult>
    >;
  }

  export interface IHandle {
    cross(request: ICrossRequest): ICrossResult;
  }
}

interface ICachedLinkVerdict {
  readonly window: evaluateOpeningWindow.IResult;
  readonly filmVerdict: FilmContinuousVerdict;
  readonly findings: readonly IAutoMovieError[];
  readonly boundCount: number;
}
