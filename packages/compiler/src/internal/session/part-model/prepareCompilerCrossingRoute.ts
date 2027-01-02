import { AutoMovieFilmPresentation } from "@automovie/film";
import type {
  IAutoMovieError,
  IAutoMovieMotionInterval,
  IAutoMoviePartPlay,
  IAutoMovieStagedMotion,
} from "@automovie/interface";
import { AutoMovieKinematicsOpeningClearance, AutoMovieKinematicsPathLaying } from "@automovie/kinematics";

import { setOwnProperty } from "../../records/setOwnProperty";
import type { IPlayedOpening } from "./IPlayedOpening";
import type { IPlayedOpenings } from "./IPlayedOpenings";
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
type KinematicsLinkResult = ReturnType<
  typeof AutoMovieKinematicsPathLaying.admitLink
>;

/**
 * Compiler crossing-route bridge binding ONLY demanded openings, delegating
 * ordered clearance pieces to Physics and continuous span/duration/bracket
 * verdicts to Kinematics (`AutoMovieKinematicsPathLaying.admitLink`), and
 * forwarding the continuous verdict and ordered findings to Film (`#8813`).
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

  const bodyIndexCache: WeakMap<
    IAutoMovieStagedMotion,
    ReadonlyMap<string, number>
  > = new WeakMap();
  const measure = AutoMovieKinematicsOpeningClearance.prepare();

  const verdictCache = new Map<string, ICachedLinkVerdict>();
  const durations = new Map<string, number>();
  for (const link of links)
    if (link.duration !== undefined) durations.set(link.id, link.duration);

  function evaluateBinding(
    linkId: string,
    binding: prepareCompilerCrossingRoute.IOpeningBinding,
    interval: IAutoMovieMotionInterval,
    crossingSeconds: number,
  ): ICachedLinkVerdict {
    const { start, end } = interval;

    let openSpans: readonly IAutoMovieMotionInterval[] | undefined =
      binding.open;
    let possibleOpenSpans: readonly IAutoMovieMotionInterval[] | undefined =
      binding.possibleOpen;
    let points: readonly IAutoMovieMotionInterval[] = [];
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
        until: "each",
        motion: binding.motion,
        openings: binding.openings,
        numbers,
        measure,
        input,
      });
      if (pieces.errors.length > 0) findings.push(...pieces.errors);
      if (!pieces.admitted) {
        const refusedWindow: KinematicsLinkResult =
          AutoMovieKinematicsPathLaying.admitLink({
            domain: interval,
            crossingSeconds,
            open: [],
          });
        const refusedResult: ICachedLinkVerdict = {
          window: refusedWindow,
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
          start, end, crossingSeconds,
        };
        verdictCache.set(linkId, refusedResult);
        return refusedResult;
      }
      points = pieces.points ?? [];
      blockedSpans = pieces.blocked;
      undecidedSpans = pieces.undecided;
    } else {
      const resolved = binding.resolve(interval);
      if (resolved.open !== undefined) openSpans = resolved.open;
      if (resolved.possibleOpen !== undefined) {
        possibleOpenSpans = resolved.possibleOpen;
      }
      points = resolved.points ?? [];
      blockedSpans = resolved.blocked ?? [];
      undecidedSpans = resolved.undecided ?? [];
      if (resolved.findings !== undefined && resolved.findings.length > 0) {
        findings.push(...resolved.findings);
      }
    }

    // Kinematics owns longest certain/possible spans, duration admission, and closure bracket selection.
    const window: KinematicsLinkResult =
      AutoMovieKinematicsPathLaying.admitLink({
        domain: interval,
        crossingSeconds,
        ...(openSpans !== undefined ? { open: openSpans } : {}),
        ...(possibleOpenSpans !== undefined
          ? { possibleOpen: possibleOpenSpans }
          : {}),
        blocked: blockedSpans,
        points,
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
      start, end, crossingSeconds,
    };
    verdictCache.set(linkId, entry);
    return entry;
  }

  return {
    portalId: (occurrenceId, portalId) => filmHandle.portalId(occurrenceId, portalId),
    cross(
      request: prepareCompilerCrossingRoute.ICrossRequest,
    ): prepareCompilerCrossingRoute.ICrossResult {
      const demandedLinks: string[] = [];
      const windowsByLink: Record<string, KinematicsLinkResult> = {};
      const linkFindings: IAutoMovieError[] = [];
      let openingsBoundThisCall: number = 0;

      const result: FilmCrossResult = filmHandle.cross({
        from: request.from,
        to: request.to,
        interval: request.interval,
        stepSeconds: request.stepSeconds,
        breakpoints: request.breakpoints,
        get state(): FilmCrossRequest["state"] {
          const state = request.state;
          return {
            riding: state.riding,
            portFrame: state.portFrame?.bind(state),
            controlValue: state.controlValue?.bind(state),
            continuousVerdict(linkId, interval) {
              const binding = Object.hasOwn(openings, linkId)
                ? openings[linkId]
                : undefined;
              if (binding === undefined) {
                return state.continuousVerdict?.(linkId, interval);
              }
              const crossingSeconds: number =
                request.crossingSeconds ??
                binding.crossingSeconds ??
                durations.get(linkId) ??
                interval.end - interval.start;
              let evaluated = verdictCache.get(linkId);
              if (!evaluated || !Object.is(evaluated.start, interval.start) ||
                  !Object.is(evaluated.end, interval.end) || !Object.is(evaluated.crossingSeconds, crossingSeconds)) {
                evaluated = evaluateBinding(linkId, binding, interval, crossingSeconds);
                ++openingsBoundThisCall;
              }
              demandedLinks.push(linkId);
              setOwnProperty(windowsByLink, linkId, structuredClone(evaluated.window));
              if (evaluated.findings.length > 0) {
                linkFindings.push(...evaluated.findings);
              }
              // The opening proof belongs to this handle. Reach and control belong to the request.
              const caller = state.continuousVerdict?.(linkId, interval);
              if (caller?.verdict === "refused" ||
                  (caller !== undefined && caller?.verdict !== "open" && evaluated.filmVerdict.verdict === "open"))
                return caller;
              return structuredClone(evaluated.filmVerdict);
            },
          };
        },
      });

      return {
        ...result,
        findings: structuredClone([...globalFindings, ...linkFindings]),
        demandedLinks,
        openingsBound: openingsBoundThisCall,
        windowsByLink,
      };
    },
  };
}

export namespace prepareCompilerCrossingRoute {
  /** Opening clearance binding driven by a staged motion and Compiler `playedOpenings`. */
  export interface IClearanceBinding {
    readonly type: "clearance";
    readonly motion: IAutoMovieStagedMotion;
    readonly openings: ReadonlyMap<string, IPlayedOpening> | IPlayedOpenings;
    readonly path: readonly string[];
    readonly bodies: readonly string[];
    readonly gap: number;
    readonly open?: readonly IAutoMovieMotionInterval[];
    readonly possibleOpen?: readonly IAutoMovieMotionInterval[];
    readonly crossingSeconds?: number;
    readonly findings?: readonly IAutoMovieError[];
  }

  /** Lazy opening-piece binding invoked only when a link is demanded on a route. */
  export interface IPiecesBinding {
    readonly type: "pieces";
    readonly open?: readonly IAutoMovieMotionInterval[];
    readonly possibleOpen?: readonly IAutoMovieMotionInterval[];
    readonly crossingSeconds?: number;
    readonly findings?: readonly IAutoMovieError[];
    readonly resolve: (interval: IAutoMovieMotionInterval) => {
      readonly open?: readonly IAutoMovieMotionInterval[];
      readonly possibleOpen?: readonly IAutoMovieMotionInterval[];
      readonly points?: readonly IAutoMovieMotionInterval[];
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
    /** Required continuous traversal duration in seconds; defaults to the binding, link duration, then interval length. */
    readonly crossingSeconds?: number;
  }

  export interface ICrossResult extends FilmCrossResult {
    /** Required global findings followed by demanded link findings in traversal/declaration order. */
    readonly findings: readonly IAutoMovieError[];

    /** Inter-space link ids whose opening bindings were actually demanded during this crossing. */
    readonly demandedLinks: readonly string[];

    /** Number of uncached opening bindings evaluated during this crossing call. */
    readonly openingsBound: number;

    /** Forwarded Kinematics continuous link admission results per demanded link. */
    readonly windowsByLink: Readonly<Record<string, KinematicsLinkResult>>;
  }

  export interface IHandle {
    /** Resolve a literal occurrence and portal before requesting a crossing. */
    readonly portalId: FilmCrossingHandle["portalId"];
    cross(request: ICrossRequest): ICrossResult;
  }
}

interface ICachedLinkVerdict {
  readonly window: KinematicsLinkResult;
  readonly filmVerdict: FilmContinuousVerdict;
  readonly findings: readonly IAutoMovieError[];
  readonly start: number;
  readonly end: number;
  readonly crossingSeconds: number;
}
