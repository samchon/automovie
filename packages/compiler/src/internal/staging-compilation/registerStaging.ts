import type {
  AutoMovieCompilerSide,
  AutoMovieStagingFindingKind,
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerStaging,
  IAutoMovieStagedLoad,
  IAutoMovieStagedMotion,
  IAutoMovieStagedState,
  IAutoMovieStaging,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingReport,
  IAutoMovieStagingResult,
  IAutoMovieStagingRidingSupport,
  IAutoMovieTolerance,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  AutoMovieKinematicsFindingPlacing,
  AutoMovieKinematicsLoadReading,
  AutoMovieKinematicsStagingPlaying,
  AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";

import type { AutoMovieCompilerStagingCompilation } from "../../services/AutoMovieCompilerStagingCompilation";
import type { ICompilationInput } from "../motion-archive/ICompilationInput";
import { findStaging } from "../motion-archive/findStaging";
import { equalValues } from "../records/equalValues";
import { scopedDeclarationKey } from "../records/scopedDeclarationKey";
import { withLocalEdition } from "../records/withLocalEdition";
import { readStaging } from "../staging/readStaging";
import { mapPlayback } from "./mapPlayback";
import { registerPasses } from "./registerPasses";
import { withReport } from "./withReport";

type Request = AutoMovieCompilerStagingCompilation.IRequest | ICompilationInput;
type PlayedRequest = Request & {
  readonly reportSeeds?: readonly number[];
};

type Operation<Value, Input = Request> = (
  context: IAutoMovieCompilerQueryContext,
  input: Input,
) => IAutoMovieStagingResult<Value, Value | null>;

interface IQuestions {
  readonly compile: Operation<IAutoMovieStagingCompilation>;
  readonly motion: Operation<IAutoMovieStagedMotion>;
  readonly report: Operation<IAutoMovieStagingReport>;
}

/** Register the common passes. Each caller binds its own compilation key. */
export function registerStaging(
  props: AutoMovieCompilerStagingCompilation.IProps,
  installed?: ReturnType<typeof registerPasses>,
  resolve?: (
    context: IAutoMovieCompilerQueryContext,
    staging: IAutoMovieStaging,
    scope: readonly IAutoMovieCompilerOwner[],
    replacements: IAutoMovieStagedMotion.IReplacement[] | undefined,
  ) => IAutoMovieStagingResult<IAutoMovieStaging, IAutoMovieStaging | null>,
  resolveReport?: (
    context: IAutoMovieCompilerQueryContext,
    staging: IAutoMovieStaging,
    asked: NonNullable<IAutoMovieStaging["report"]>,
  ) => {
    readonly requests: NonNullable<IAutoMovieStaging["report"]>;
    restore(answer: AutoMovieKinematicsStagingPlaying.IReported): AutoMovieKinematicsStagingPlaying.IReported;
  } | undefined,
  resolveEnvironmentAxes?: (
    context: IAutoMovieCompilerQueryContext,
    staging: IAutoMovieStaging,
    motion: IAutoMovieStagedMotion,
    continues: IAutoMovieStagedState | null | undefined,
    timed: Pick<AutoMovieKinematicsStepPlaying.ITimed, "staging" | "schedule">,
  ) => {
    readonly motion: IAutoMovieStagedMotion;
    readonly findings: readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[];
    readonly layoutOf?: (
      bodyId: string,
      second: number,
      side?: AutoMovieCompilerSide,
    ) => IAutoMovieCompiledEnvironment | null;
  } | undefined,
  resolveRidingSupports?: (
    context: IAutoMovieCompilerQueryContext,
    staging: IAutoMovieStaging,
  ) => readonly IAutoMovieStagingRidingSupport[] | undefined,
): IQuestions & {
  /** Callbacks behind records whose keys already include a normalized demand. */
  readonly normalized: IQuestions;
  readonly prepareLoads: Operation<IAutoMovieCompilerStaging.ILoadReader>;
  readonly loads: Operation<readonly (IAutoMovieStagedLoad | null)[], Request & Pick<AutoMovieCompilerStagingCompilation.ILoadRequest, "second" | "side">>;
} {
  const passes = installed ?? registerPasses(props.records);
  // Normalize away `demand.report` and authored `staging.report` so motion, loads,
  // report and compile share one played record without re-solving on report-only edits.
  const stripReport = (staging: IAutoMovieStaging): IAutoMovieStaging => {
    if (staging.report === undefined) return staging;
    const { report: _report, ...rest } = staging;
    return rest;
  };
  const withAuthoredReport = <T extends { readonly staging: IAutoMovieStaging }>(
    resolved: T,
    authored: IAutoMovieStaging["report"],
  ): T => {
    if (resolved.staging.report === authored) return resolved;
    const { report: _prev, ...rest } = resolved.staging;
    return {
      ...resolved,
      staging: authored === undefined ? rest : { ...rest, report: authored },
    };
  };
  const baseToleranceOf = (
    context: IAutoMovieCompilerQueryContext,
    request: Request,
  ): IAutoMovieTolerance | undefined => {
    if (request.demand?.tolerance === undefined) return undefined;
    if (!("id" in request)) return request.staging.tolerance;
    const member = context.member("staging", request.id, request.scope);
    return member?.field("tolerance")?.value;
  };
  const motionRequestOf = (source: Request): Request => {
    let request: Request = source;
    if (request.demand?.report === false) {
      const { demand, ...input } = request;
      const { report: _untested, ...rest } = demand;
      request = Object.keys(rest).length === 0 ? input : { ...input, demand: rest };
    }
    if ("id" in request) return request;
    const { staging, continues, demand } = request;
    return {
      staging: stripReport(staging),
      ...(continues && { continues }),
      ...(demand && { demand }),
    };
  };
  const identity = (request: Request): string => "id" in request
    ? scopedDeclarationKey(request.id, request.scope)
    : request.staging.id;

  // Content-addressed session records owned by the compiler store (`store.records` /
  // `store.beside`) so declaration-referenced stagings (`{ id }`) reuse exact reverts
  // (`A -> B -> A`) within the existing cache budget (`capacity` / `trim`) and dispose
  // completely on `database.close()` with zero closure-retained payloads and zero
  // cross-session sharing (`opaque: true`, non-shareable).
  interface IPlayedContentInput {
    readonly unit: string;
    readonly staging: IAutoMovieStaging;
    readonly continues: IAutoMovieStagedState | null;
    readonly demand: AutoMovieCompilerStagingCompilation.IRequest["demand"];
    readonly ridingSupports?: readonly IAutoMovieStagingRidingSupport[];
    readonly placementStarts?: readonly string[];
  }
  // Keep the solved data. Each optional index can be rebuilt from that data
  // and may still refer to a trial selection or a request's surface loans.
  const save = (played: AutoMovieKinematicsStagingPlaying.IPlayed) =>
    mapPlayback(played, ({
      passes: _passes,
      replay: _replay,
      names: _names,
      weights: _weights,
      targetBodies: _targetBodies,
      rated: _rated,
      jointIndex: _jointIndex,
      roots: _roots,
      impacts: _impacts,
      ...plan
    }) => plan);
  type Played = ReturnType<typeof save>;
  interface IEdition {
    readonly number: number;
    readonly supports?: readonly IAutoMovieStagingRidingSupport[];
    readonly decorated?: true;
    readonly fitted?: true;
  }
  // A checked report names this session's exact play, including its support graph.
  let edition = 0;
  const editions = new WeakMap<Played, IEdition>();
  const play = (
    context: IAutoMovieCompilerQueryContext,
    before: Played | null | undefined,
    input: Omit<AutoMovieKinematicsStagingPlaying.IProps, "passes" | "before" | "rig" | "inspect">,
  ): IAutoMovieStagingResult<Played, Played | null> => {
    const services = passes(context);
    // A binding can disappear when a request returns to the inline path.
    // Check both directions before lending any legs, looks or solved targets.
    const previous = before ? editions.get(before) : undefined;
    const prior = previous?.supports;
    const supports = input.ridingSupports;
    const compatible = prior === supports ||
      (prior !== undefined && supports !== undefined && equalValues(prior, supports));
    // An edit can change the fitted targets without changing the neutral rig.
    // Only the database can certify the old fit through its recorded reads.
    const fitted = input.staging.bodies.some((body) => body.fittings?.length);
    const lent = before && compatible && !fitted && !previous?.fitted
      ? mapPlayback(before, (plan) => ({ ...plan, passes: services }))
      : null;
    const runPlay = () => AutoMovieKinematicsStagingPlaying.play({
      ...input,
      before: lent,
      passes: services,
      rig: (reference, options) => props.rig(context, reference, options),
      inspect: props.inspect ? (seen) => props.inspect!(context, seen) : undefined,
    });
    const answer = lent !== null && context.observe
      ? context.observe("stagingCompilation.playLent", runPlay)
      : runPlay();
    // Inline and declaration-backed plays both supply an exact report basis.
    // Give the basis an edition only after stripping the request's callbacks.
    const retain = (played: AutoMovieKinematicsStagingPlaying.IPlayed): Played => {
      const value = save(played);
      editions.set(value, {
        number: ++edition,
        ...(fitted && { fitted }),
        ...(supports?.length && { supports }),
      });
      return value;
    };
    return answer.success
      ? { ...answer, value: retain(answer.value) }
      : { ...answer, value: answer.value && retain(answer.value) };
  };
  const reportPlayback = (
    context: IAutoMovieCompilerQueryContext,
    played: Played,
    report: IAutoMovieStaging["report"],
  ): AutoMovieKinematicsStagingPlaying.IReported => {
    const services = passes(context);
    const { reportBasis } = played;
    const staging = withAuthoredReport(
      reportBasis.type === "played" ? reportBasis.timed.staging : reportBasis.staging,
      report,
    );
    // Reporting reads only the final plan. Never reconstruct edit histories here.
    const { legs: _legs, ...rest } = played;
    return AutoMovieKinematicsStagingPlaying.report(services, {
      ...rest,
      reportBasis: reportBasis.type === "played"
        ? { ...reportBasis, timed: { ...reportBasis.timed, staging, passes: services } }
        : { ...reportBasis, staging },
    });
  };
  interface ICheckedReportContentInput {
    readonly unit: string;
    readonly played: Played;
    readonly edition: IEdition;
    readonly report: IAutoMovieStaging["report"];
  }

  // An unreadable declaration never asks the inner record. After repeated
  // edits it may have retired while the outer play still owns its last value.
  let loan: { readonly unit: string; readonly value: Played } | undefined;
  const playedContent = props.records.record<
    IPlayedContentInput,
    Played,
    AutoMovieStagingFindingKind,
    Played | null
  >({
    name: "stagingCompilation.playedContent",
    opaque: true,
    borrowable: true,
    settled: true,
    identity: ({ unit }) => unit,
    compute: (context, input, before) => {
      const prior = before ?? (loan?.unit === input.unit ? loan.value : undefined);
      return play(context, prior, {
        staging: input.staging,
        continues: input.continues,
        demand: input.demand,
        ...(input.placementStarts && { placementStarts: input.placementStarts }),
        ...(input.ridingSupports !== undefined && input.ridingSupports.length > 0
          ? { ridingSupports: input.ridingSupports }
          : {}),
      });
    },
  });

  function readContent(
    context: IAutoMovieCompilerQueryContext,
    input: IPlayedContentInput,
    before: Played | null | undefined,
  ): ReturnType<typeof playedContent> {
    // Only an unmodified play is an input to Kinematics. Axis resolution
    // and placement replacements belong to the outer edition alone.
    const saved = loan;
    const prior = before && editions.get(before);
    loan = before && prior && !prior.decorated ? { unit: input.unit, value: before } : undefined;
    try {
      return playedContent(context, input);
    } finally {
      loan = saved;
    }
  }

  const stripRidingSupportStatements = (
    report: IAutoMovieStagingReport,
    ridingSupports: readonly IAutoMovieStagingRidingSupport[] | undefined,
  ): IAutoMovieStagingReport => {
    if (ridingSupports === undefined || ridingSupports.length === 0) return report;
    const ids = new Set<string>(ridingSupports.map(({ id }) => id));
    const filtered = report.statements.filter(
      ({ statement }) => !(statement.path.length === 1 && ids.has(statement.path[0]!)),
    );
    return filtered.length === report.statements.length
      ? report
      : { ...report, statements: filtered };
  };

  const checkedReportContent = props.records.record<
    ICheckedReportContentInput,
    AutoMovieKinematicsStagingPlaying.IReported,
    AutoMovieStagingFindingKind,
    AutoMovieKinematicsStagingPlaying.IReported | null
  >({
    name: "stagingCompilation.checkedReportContent",
    // Edition numbers belong only to this session. The checked public report
    // remains a frozen plain answer, but this lookup must never cross stores.
    opaque: true,
    identity: ({ unit }) => unit,
    key: withLocalEdition<ICheckedReportContentInput>(({ edition, report }) => [edition.number, report]),
    compute: (context, { played, edition, report: effectiveReport }) => {
      const reported = reportPlayback(context, played, effectiveReport);
      const report = stripRidingSupportStatements(
        reported.report,
        edition.supports,
      );
      return {
        success: true,
        value: report === reported.report ? reported : { ...reported, report },
      };
    },
  });

  // A session tracks the selected rows here. Neither a load sample nor another
  // product needs to read and encode them again to ask for this play.
  const played = props.records.record<
    PlayedRequest,
    Played,
    AutoMovieStagingFindingKind,
    Played | null
  >({
    name: "stagingCompilation.played",
    opaque: true,
    borrowable: true,
    settled: true,
    identity,
    compute: (context, request, before) => {
      const { continues, demand, reportSeeds } = request;
      if (
        demand?.point !== undefined &&
        (!Number.isFinite(demand.point.second) || demand.point.second < 0)
      ) {
        return {
          success: false,
          value: null,
          errors: [
            {
              domain: "compiler",
              kind: "range",
              severity: "error",
              producer: "staging.motion",
              path: "",
              segments: ["demand", "point", "second"],
              sources: [],
              iterations: [],
              value: demand.point.second,
              expected: "A finite nonnegative point second",
              reason: `Point demand second ${demand.point.second} must be finite and nonnegative.`,
              fix: "Request a nonnegative second within the staging duration.",
            },
          ],
        };
      }
      let staging: IAutoMovieStaging;
      if ("id" in request) {
        const found = findStaging(context, request, "staging.motion");
        if (!found.success) return found;
        staging = readStaging(found.value, false);
      } else staging = request.staging;
      // The demand trace reads contact occurrences. Request no measurements
      // during playback. buildReport supplies the actual times and limits.
      if (reportSeeds)
        staging = {
          ...staging,
          report: reportSeeds.map((statement) => ({
            type: "contact-sampling", statement, seconds: [], maxDistance: 0,
          })),
        };
      return AutoMovieKinematicsStepPlaying.tell(staging.id, "compile", null, () => {
        // A part scene has already placed its bodies and supplies even an empty support list.
        const replacements: IAutoMovieStagedMotion.IReplacement[] | undefined =
          resolve && "id" in request && request.ridingSupports === undefined &&
          staging.bodies.some(({ replaces }) => replaces !== undefined) ? [] : undefined;
        const named = resolve?.(context, staging, "id" in request ? request.scope : [], replacements);
        if (named && !named.success && named.value === null)
          return {
            success: false,
            value: null,
            errors: named.errors,
            ...(named.warnings ? { warnings: named.warnings } : {}),
          };
        const resolvedStaging = named?.value ?? staging;
        const placementStarts = replacements?.length
          ? staging.bodies.filter((body, i) => body.replaces && !body.start &&
              resolvedStaging.bodies[i]?.start !== undefined).map(({ id }) => id)
          : undefined;
        const normalizedContinues = continues ?? null;
        const boundRiding = ("id" in request ? request.ridingSupports : undefined) ??
          resolveRidingSupports?.(context, resolvedStaging);
        const ridingSupports =
          boundRiding !== undefined && boundRiding.length > 0
            ? boundRiding
            : undefined;
        // Declaration-referenced, control/water-resolved, or riding-support-bound stagings
        // delegate to the content-keyed `playedContent` record so `store.beside` retains
        // exact reverts within cache budget and keys on resolved riding supports (#8811).
        // Inline `{ staging }` callers (`openStagingCompilation`) without riding supports
        // already carry full content in `played`'s own version key.
        const useContentRecord: boolean =
          "id" in request ||
          resolvedStaging !== staging ||
          ridingSupports !== undefined;
        const result = useContentRecord
          ? readContent(context, {
              unit: identity(request),
              staging: resolvedStaging,
              continues: normalizedContinues,
              demand,
              ...(placementStarts?.length && { placementStarts }),
              ...(ridingSupports !== undefined ? { ridingSupports } : {}),
            }, before)
          : play(context, before, {
              staging: resolvedStaging,
              continues: normalizedContinues,
              demand,
            });

        let finalValue = result.value;
        let resultErrors: readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] =
          result.success ? [] : result.errors;
        let resultWarnings: readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] =
          result.warnings ?? [];
        let axisFindings: readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
        let extraFindings: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
        let currentStaging = resolvedStaging;
        let currentAxes: ReturnType<NonNullable<typeof resolveEnvironmentAxes>> | undefined;
        const applyAxes = (
          value: Played,
          stagingForAxes: IAutoMovieStaging,
        ): {
          readonly value: Played;
          readonly axes: ReturnType<NonNullable<typeof resolveEnvironmentAxes>> | undefined;
        } => {
          if (!resolveEnvironmentAxes) return { value, axes: undefined };
          const basis = value.reportBasis;
          const timed = basis.type === "played" ? basis.timed : basis;
          const hasSets = timed.staging.statements.some(({ statement }) => statement.type === "set");
          const hasInherited: boolean =
            continues?.environmentStates !== undefined &&
            Object.keys(continues.environmentStates).length > 0;
          if (!(hasSets || hasInherited || stagingForAxes.bodies.some(
            ({ rig }) => rig.type === "reference" && rig.target === "environment",
          ))) return { value, axes: undefined };
          const axes = resolveEnvironmentAxes(context, stagingForAxes, value.motion, continues, timed);
          if (!axes) return { value, axes: undefined };
          let next = value;
          if (axes.motion !== value.motion) {
            const prior = editions.get(value);
            // Kinematics names the movement before the selected layouts are known.
            // Both the report and the archived play must identify the completed timeline.
            const motion: IAutoMovieStagedMotion = axes.motion.environmentStates === undefined ||
                !axes.motion.digest || axes.motion.digest !== value.motion.digest
              ? axes.motion
              : {
                  ...axes.motion,
                  digest: context.digest([axes.motion.digest, axes.motion.environmentStates]),
                };
            next = { ...value, motion };
            if (prior) editions.set(next, { ...prior, number: ++edition, decorated: true });
          }
          return { value: next, axes };
        };
        if (finalValue !== null) {
          const applied = applyAxes(finalValue, currentStaging);
          finalValue = applied.value;
          currentAxes = applied.axes;
          axisFindings = applied.axes?.findings ?? [];
        }
        if (finalValue !== null && currentAxes?.layoutOf && replacements?.length && placementStarts?.length) {
          for (let pass = 0; pass < 2; ++pass) {
            let changed = false;
            const bodies = [...currentStaging.bodies];
            for (const claim of replacements ?? []) {
              if (!placementStarts?.includes(claim.body)) continue;
              const motionBody = finalValue.motion.bodies.find(({ id }) => id === claim.body);
              const referenceSecond: number = motionBody === undefined
                ? finalValue.motion.interval.start
                : typeof motionBody.pickup === "number"
                  ? motionBody.pickup
                  : motionBody.exists[0]?.start ?? finalValue.motion.interval.start;
              const layout = currentAxes.layoutOf(claim.ground, referenceSecond, "right");
              if (!layout) continue;
              const placement = layout.placements.find((candidate) =>
                candidate.path.length === claim.path.length &&
                candidate.path.every((segment, i) => segment === claim.path[i]) &&
                candidate.iterations.length === claim.iterations.length &&
                candidate.iterations.every((iteration, i) => iteration === claim.iterations[i]));
              const bodyIndex = bodies.findIndex(({ id }) => id === claim.body);
              const body = bodies[bodyIndex];
              if (!placement) {
                if (pass === 0) {
                  extraFindings.push({
                    domain: "compiler",
                    producer: "staging.replacements",
                    severity: "error",
                    kind: "reference",
                    path: "",
                    segments: ["bodies", bodyIndex < 0 ? claim.body : bodyIndex, "replaces"],
                    sources: [],
                    iterations: [],
                    value: claim.body,
                    expected: `A placement ${JSON.stringify(claim.path)} active at ${referenceSecond} s in staging "${staging.id}"`,
                    reason: `Replacement body "${claim.body}" has no active placement ${JSON.stringify(claim.path)} at its default start/takeover ${referenceSecond} s.`,
                    fix: "Keep the replaced placement active at the body's default start or give the body an explicit start.",
                  });
                }
                continue;
              }
              if (!body?.start) continue;
              if (sameRigidFrame(placement.frame, body.start.place)) continue;
              bodies[bodyIndex] = {
                ...body,
                start: { ...body.start, place: placement.frame },
              };
              changed = true;
            }
            if (!changed) break;
            const nextStaging: IAutoMovieStaging = { ...currentStaging, bodies };
            const rerun = play(context, undefined, {
              staging: nextStaging,
              continues: normalizedContinues,
              demand,
            });
            if (rerun.value === null) break;
            currentStaging = nextStaging;
            finalValue = rerun.value;
            resultErrors = rerun.success ? [] : rerun.errors;
            resultWarnings = rerun.warnings ?? [];
            const applied = applyAxes(finalValue, currentStaging);
            finalValue = applied.value;
            currentAxes = applied.axes;
            axisFindings = applied.axes?.findings ?? [];
            if (!currentAxes?.layoutOf) break;
          }
        }
        if (finalValue && replacements) {
          const prior = editions.get(finalValue);
          const { motion } = finalValue;
          finalValue = {
            ...finalValue,
            motion: {
              ...motion,
              replacements,
              digest: motion.digest && context.digest([motion.digest, replacements]),
            },
          };
          if (prior) editions.set(finalValue, { ...prior, number: ++edition, decorated: true });
        }
        const allAxisFindings = [...axisFindings, ...extraFindings];
        // Forward the inspected play and its findings together when resolution added nothing.
        if (finalValue === result.value && allAxisFindings.length === 0 &&
            !named?.warnings?.length && (!named || named.success))
          return result;
        const axisErrors = allAxisFindings.filter((f) => f.severity === "error");
        const axisWarnings = allAxisFindings.filter((f) => f.severity !== "error");
        const warnings = [
          ...(named?.warnings ?? []),
          ...resultWarnings,
          ...axisWarnings,
        ];
        const errors = [
          ...(named && !named.success ? named.errors : []),
          ...resultErrors,
          ...axisErrors,
        ];
        if (errors.length === 0 && finalValue !== null) {
          return warnings.length > 0
            ? { success: true, value: finalValue, warnings }
            : { success: true, value: finalValue };
        }
        return {
          success: false,
          value: finalValue,
          errors,
          ...(warnings.length > 0 ? { warnings } : {}),
        };
      });
    },
  });

  const loadReader = props.records.record<
    Request,
    IAutoMovieCompilerStaging.ILoadReader,
    AutoMovieStagingFindingKind,
    IAutoMovieCompilerStaging.ILoadReader | null
  >({
    name: "stagingCompilation.loadReader",
    opaque: true,
    borrowable: true,
    identity,
    compute: (context, request) => {
      const drawn = played(context, request);
      const { value } = drawn;
      if (value === null)
        return {
          success: false,
          errors: drawn.success ? [] : drawn.errors,
          ...(drawn.warnings && { warnings: drawn.warnings }),
          value: null,
        };
      const { motion, timed } = value;
      const source = timed === undefined || motion.relations.length === 0
        ? null
        : { ...timed, motion };
      const prepared = source && AutoMovieKinematicsLoadReading.prepare(source);
      const reader: IAutoMovieCompilerStaging.ILoadReader = {
        read: ({ second, side }) =>
          prepared === null ? [] : prepared.read(second, side),
      };
      // Charge the reader's actual inputs. Keeping the whole played answer
      // here would pin its correction rounds and previous edition after eviction.
      if (source) Object.defineProperty(reader, LOAD_SOURCE, {
        value: source,
        enumerable: false,
      });
      return drawn.success
        ? {
            success: true,
            value: reader,
            ...(drawn.warnings && { warnings: drawn.warnings }),
          }
        : {
            success: false,
            value: reader,
            errors: drawn.errors,
            ...(drawn.warnings && { warnings: drawn.warnings }),
          };
    },
  });

  const prepareLoads = (
    context: IAutoMovieCompilerQueryContext,
    request: Request,
    producer = "staging.prepareLoads",
  ): ReturnType<AutoMovieCompilerStagingCompilation.IPrepareLoads> => {
    const input: Request = withReport(request, baseToleranceOf(context, request));
    const reader = loadReader(context, motionRequestOf(input));
    if (reader.value === null && "id" in request) {
      const found = findStaging(context, request, producer);
      if (!found.success) return found;
    }
    return reader;
  };

  const playedRequestOf = (
    request: Request,
    authoredReport: IAutoMovieStaging["report"],
  ): PlayedRequest => {
    const basePlayedRequest = motionRequestOf(request);
    const keepReportForPoint =
      request.demand?.report !== false &&
      request.demand?.point !== undefined &&
      request.demand?.horizon === undefined;
    const withPointReport: Request = keepReportForPoint
      ? {
          ...basePlayedRequest,
          demand: { ...basePlayedRequest.demand, report: true },
        }
      : basePlayedRequest;
    if (request.demand?.report === false || request.demand?.outputs === undefined || !authoredReport)
      return withPointReport;
    const contacts = new Set<number>();
    for (const part of authoredReport)
      if (typeof part !== "string" && part.type === "contact-sampling")
        contacts.add(part.statement);
    return contacts.size
      ? { ...withPointReport, reportSeeds: [...contacts].sort((a, b) => a - b) }
      : withPointReport;
  };

  // Transient synchronous handoff from `buildReport` to its enclosing `compile` call so
  // cold `compile` avoids a second `played` lookup without retaining uncharged motion bytes
  // across the lifetime of cached reports.
  const handoff: {
    built?: {
      readonly report: IAutoMovieStagingReport;
      readonly motion: IAutoMovieStagedMotion;
    };
  } = {};
  const readBuilt = ():
    | {
        readonly report: IAutoMovieStagingReport;
        readonly motion: IAutoMovieStagedMotion;
      }
    | undefined => handoff.built;

  const buildReport = (
    context: IAutoMovieCompilerQueryContext,
    request: Request,
  ): IAutoMovieStagingResult<
    IAutoMovieStagingReport,
    IAutoMovieStagingReport | null
  > => {
    let authoredReport: IAutoMovieStaging["report"];
    if ("id" in request) {
      const found = findStaging(context, request, "staging.report");
      if (!found.success) return found;
      authoredReport = found.value.field("report")?.value;
    } else authoredReport = request.staging.report;
    const drawn = played(context, playedRequestOf(request, authoredReport));
    if (drawn.value === null)
      return {
        success: false,
        value: null,
        errors: drawn.success ? [] : drawn.errors,
        ...(drawn.warnings && { warnings: drawn.warnings }),
      };
    const { motion, reportBasis } = drawn.value;
    const baseStaging = reportBasis.type === "played"
      ? reportBasis.timed.staging
      : reportBasis.staging;
    if (request.demand?.report === false) {
      const staging = withAuthoredReport(baseStaging, authoredReport);
      const report = stripRidingSupportStatements(
        AutoMovieKinematicsStepPlaying.untested(staging, motion),
        editions.get(drawn.value)?.supports,
      );
      handoff.built = { report, motion };
      return drawn.success
        ? { ...drawn, value: report }
        : { ...drawn, value: report };
    }
    const bound = authoredReport && resolveReport?.(context, baseStaging.staging, authoredReport);
    const effectiveReport = bound?.requests ?? authoredReport;
    const current = editions.get(drawn.value);
    let result: AutoMovieKinematicsStagingPlaying.IReported;
    if (current !== undefined) {
      const answered = checkedReportContent(context, {
        unit: identity(request),
        played: drawn.value,
        edition: current,
        report: effectiveReport,
      });
      if (answered.value === null)
        return {
          success: false,
          value: null,
          errors: answered.success ? [] : answered.errors,
          ...(answered.warnings ? { warnings: answered.warnings } : {}),
        };
      result = answered.value;
    } else {
      result = reportPlayback(context, drawn.value, effectiveReport);
    }
    const reported = bound ? bound.restore(result) : result;
    const all = AutoMovieKinematicsFindingPlacing.distinct([
      ...AutoMovieKinematicsFindingPlacing.read(drawn),
      ...reported.findings,
    ]);
    const errors = all.filter(({ severity }) => severity === "error");
    const warnings = all.filter(({ severity }) => severity !== "error");
    const beside = warnings.length === 0 ? {} : { warnings };
    handoff.built = { report: reported.report, motion };
    return errors.length === 0
      ? { success: true, value: reported.report, ...beside }
      : { success: false, value: reported.report, errors, ...beside };
  };

  // Share the checked report across standalone `staging.report` and `staging.compile`
  // without wrapping or freezing `motion` or preparing a laid movement draft twice.
  const checkedReport = props.records.record<
    Request,
    IAutoMovieStagingReport,
    AutoMovieStagingFindingKind,
    IAutoMovieStagingReport | null
  >({
    name: "stagingCompilation.checkedReport",
    frozen: true,
    settled: true,
    identity,
    compute: (context, request) => buildReport(context, request),
  });

  const normalized: IQuestions = {
    compile: (context, request) => {
      const priorBuilt = handoff.built;
      handoff.built = undefined;
      let checked: ReturnType<typeof checkedReport>;
      let captured: ReturnType<typeof readBuilt>;
      try {
        checked = checkedReport(context, request);
        captured = readBuilt();
      } finally {
        handoff.built = priorBuilt;
      }
      if (checked.value === null) {
        if ("id" in request) {
          const found = findStaging(context, request, "staging.compile");
          if (!found.success) return found;
        }
        return {
          success: false,
          value: null,
          errors: checked.success ? [] : checked.errors,
          ...(checked.warnings && { warnings: checked.warnings }),
        };
      }
      let motion: IAutoMovieStagedMotion | undefined =
        captured && captured.report === checked.value ? captured.motion : undefined;
      if (motion === undefined) {
        let authoredReport: IAutoMovieStaging["report"];
        if (request.demand?.report !== false && request.demand?.outputs !== undefined) {
          if ("id" in request) {
            const found = findStaging(context, request, "staging.compile");
            if (!found.success) return found;
            authoredReport = found.value.field("report")?.value;
          } else authoredReport = request.staging.report;
        }
        const drawn = played(context, playedRequestOf(request, authoredReport));
        if (drawn.value === null)
          return {
            success: false,
            value: null,
            errors: drawn.success ? [] : drawn.errors,
            ...(drawn.warnings && { warnings: drawn.warnings }),
          };
        motion = drawn.value.motion;
      }
      const compilation: IAutoMovieStagingCompilation = {
        motion,
        report: checked.value,
      };
      return checked.success
        ? { ...checked, value: compilation }
        : { ...checked, value: compilation };
    },
    report: (context, request) => {
      const priorBuilt = handoff.built;
      handoff.built = undefined;
      try {
        return checkedReport(context, request);
      } finally {
        handoff.built = priorBuilt;
      }
    },
    motion: (context, request) => {
      const drawn = played(context, motionRequestOf(request));
      return drawn.success
        ? { ...drawn, value: drawn.value.motion }
        : { ...drawn, value: drawn.value && drawn.value.motion };
    },
  };
  return {
    normalized,
    compile: (context, request) =>
      normalized.compile(context, withReport(request, baseToleranceOf(context, request), "compile")),
    report: (context, request) =>
      normalized.report(context, withReport(request, baseToleranceOf(context, request))),
    motion: (context, request) =>
      normalized.motion(context, withReport(request, baseToleranceOf(context, request))),
    prepareLoads,
    loads: (context, request) => {
      const { second, side, ...input } = request;
      const reader = prepareLoads(context, input, "staging.loads");
      if (reader.value === null)
        return {
          success: false,
          value: null,
          errors: reader.success ? [] : reader.errors,
          ...(reader.warnings && { warnings: reader.warnings }),
        };
      const values = reader.value.read({ second, side });
      return reader.success
        ? {
            success: true,
            value: values,
            ...(reader.warnings && { warnings: reader.warnings }),
          }
        : {
            success: false,
            value: values,
            errors: reader.errors,
            ...(reader.warnings && { warnings: reader.warnings }),
          };
    },
  };
}

/** Attach the retained load inputs to their reader for opaque byte accounting. */
const LOAD_SOURCE: unique symbol = Symbol("loadSource");

function sameRigidFrame(a: IAutoMovieRigidTransform, b: IAutoMovieRigidTransform): boolean {
  return Object.is(a.position.x, b.position.x) &&
    Object.is(a.position.y, b.position.y) &&
    Object.is(a.position.z, b.position.z) &&
    Object.is(a.rotation.x, b.rotation.x) &&
    Object.is(a.rotation.y, b.rotation.y) &&
    Object.is(a.rotation.z, b.rotation.z) &&
    Object.is(a.rotation.w, b.rotation.w);
}
