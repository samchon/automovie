import type {
  AutoMovieCompilerSide,
  AutoMovieStagingFindingKind,
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerOwner,
  IAutoMovieEnvironment,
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
import type { IWorkspaceContext } from "../records/IWorkspaceContext";
import { RESERVE_COPY } from "../records/RESERVE_COPY";
import { equalValues } from "../records/equalValues";
import { scopedDeclarationKey } from "../records/scopedDeclarationKey";
import { withLocalEdition } from "../records/withLocalEdition";
import { readStaging } from "../staging/readStaging";
import { prepareReplacementPaths } from "../session/part-model/prepareReplacementPaths";
import { rigFinding } from "../rig-reading/rigFinding";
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
    replacements?: readonly IAutoMovieStagedMotion.IReplacement[],
    scope?: readonly IAutoMovieCompilerOwner[],
  ) => {
    readonly motion: IAutoMovieStagedMotion;
    readonly findings: readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[];
    readonly timedLayouts?: boolean;
    readonly layoutOf?: (
      bodyId: string,
      second: number,
      side?: AutoMovieCompilerSide,
    ) => IAutoMovieCompiledEnvironment | null;
    readonly baseLayoutOf?: (bodyId: string) => IAutoMovieCompiledEnvironment | null;
  } | undefined,
  resolveRidingSupports?: (
    context: IAutoMovieCompilerQueryContext,
    staging: IAutoMovieStaging,
  ) => readonly IAutoMovieStagingRidingSupport[] | undefined,
  markTrusted?: (item: object) => void,
  markImmutable?: (item: object) => void,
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
    readonly attachmentPairs?: ICompilationInput["attachmentPairs"];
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
    readonly attachmentPairs?: ICompilationInput["attachmentPairs"];
    readonly number: number;
    readonly supports?: readonly IAutoMovieStagingRidingSupport[];
    readonly decorated?: true;
    readonly fitted?: true;
    readonly lostRig?: true;
  }
  // A checked report names this session's exact play, including its support graph.
  let edition = 0;
  const editions = new WeakMap<Played, IEdition>();
  const play = (
    context: IAutoMovieCompilerQueryContext,
    before: Played | null | undefined,
    input: Omit<AutoMovieKinematicsStagingPlaying.IProps, "passes" | "before" | "rig" | "inspect">,
    attachmentPairs?: ICompilationInput["attachmentPairs"],
  ): IAutoMovieStagingResult<Played, Played | null> => {
    const services = passes(context, attachmentPairs);
    // A binding can disappear when a request returns to the inline path.
    // Check both directions before lending any legs, looks or solved targets.
    const previous = before ? editions.get(before) : undefined;
    const prior = previous?.supports;
    const supports = input.ridingSupports;
    const compatible = prior === supports ||
      (prior !== undefined && supports !== undefined && equalValues(prior, supports, false, services.debit));
    // An edit can change the fitted targets without changing the neutral rig.
    // Only the database can certify the old fit through its recorded reads.
    const fitted = input.staging.bodies.some((body) => body.fittings?.length);
    const samePairs = previous?.attachmentPairs === attachmentPairs ||
      (previous?.attachmentPairs !== undefined && attachmentPairs !== undefined &&
        equalValues(previous.attachmentPairs, attachmentPairs, false, services.debit));
    const lent = before && samePairs && compatible && !fitted && !previous?.fitted && !previous?.lostRig
      ? mapPlayback(before, (plan) => ({ ...plan, passes: services }))
      : null;
    let missingRig = false;
    const runPlay = () => AutoMovieKinematicsStagingPlaying.play({
      ...input,
      before: lent,
      passes: services,
      rig: (reference, options) => {
        const rig = props.rig(context, reference, options);
        if (rig.value === null) missingRig = true;
        return rig;
      },
      inspect: props.inspect ? (seen) => props.inspect!(context, seen) : undefined,
    });
    const answer = lent !== null && context.observe
      ? context.observe("stagingCompilation.playLent", runPlay)
      : runPlay();
    // A null answer keeps the previous play as a hint. After a rig disappears
    // its admission must read the base and motion passes again on restoration,
    // even when the restored declaration matches the hint exactly.
    if (missingRig && answer.value === null && before && previous && !previous.lostRig)
      editions.set(before, { ...previous, lostRig: true });
    // Inline and declaration-backed plays both supply an exact report basis.
    // Give the basis an edition only after stripping the request's callbacks.
    const retain = (played: AutoMovieKinematicsStagingPlaying.IPlayed): Played => {
      const value = save(played);
      if (markTrusted !== undefined) {
        markTrusted(value.reportBasis);
        if (value.legs !== undefined) markTrusted(value.legs);
        if (value.flights !== undefined) markTrusted(value.flights);
      }
      editions.set(value, {
        number: ++edition,
        ...(fitted && { fitted }),
        ...(supports?.length && { supports }),
        ...(attachmentPairs && { attachmentPairs }),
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
      }, input.attachmentPairs);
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
        staging = readStaging(found.value, false, markImmutable);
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
        let placementStarts = replacements?.length
          ? staging.bodies.filter((body, i) => body.replaces && !body.start &&
              resolvedStaging.bodies[i]?.start !== undefined).map(({ id }) => id)
          : undefined;
        const normalizedContinues = continues ?? null;
        const attachmentPairs = installed && "id" in request ? request.attachmentPairs : undefined;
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
              ...(attachmentPairs && { attachmentPairs }),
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
        const extraFindings: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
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
          const axes = resolveEnvironmentAxes(
            context, stagingForAxes, value.motion, continues, timed, replacements,
            "id" in request ? request.scope : undefined,
          );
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
        if (finalValue !== null && resolveEnvironmentAxes && replacements?.length) {
          const originalStarts = new Map<string, IAutoMovieStaging["bodies"][number]["start"]>();
          for (const body of staging.bodies)
            if (!originalStarts.has(body.id)) originalStarts.set(body.id, body.start);
          const groundInfos = currentStaging.bodies
            .filter(({ id, rig }) =>
              rig.type === "reference" && rig.target === "environment" &&
              !replacements.some((claim) => claim.body === id))
            .map((body) => {
              const rig = body.rig as Extract<typeof body.rig, { type: "reference" }>;
              const declaration = context.member("environment", rig.id, rig.scope);
              let expand: ReturnType<typeof prepareReplacementPaths> | undefined;
              return {
                body: body.id,
                expanded: (claim: IAutoMovieStagedMotion.IReplacement): readonly string[] => {
                  if (!claim.iterations.length) return claim.path;
                  expand ??= prepareReplacementPaths(declaration?.field("space")?.value);
                  return expand({ path: claim.path, iterations: claim.iterations });
                },
              };
            });
          const matchActive = (claim: IAutoMovieStagedMotion.IReplacement, referenceSecond: number) => {
            const matches: { readonly ground: string; readonly placement: IAutoMovieEnvironment.IPlacement }[] = [];
            const axes = currentAxes;
            if (axes === undefined) return { failed: true, matches };
            let failed = false;
            for (const ground of groundInfos) {
              let layout = axes.layoutOf?.(ground.body, referenceSecond, "right") ?? null;
              if (layout === null && axes.timedLayouts) {
                failed = true;
                continue;
              }
              if (layout === null) {
                const base = axes.baseLayoutOf?.(ground.body) ?? null;
                if (base === null) {
                  failed = true;
                  continue;
                }
                layout = base;
              }
              const expanded = ground.expanded(claim);
              const paths: readonly (readonly string[])[] =
                expanded === claim.path ? [claim.path] : [expanded, claim.path];
              for (const path of paths) {
                const before = matches.length;
                for (const placement of layout.placements) {
                  if (path.length !== placement.path.length ||
                      !path.every((segment, i) => segment === placement.path[i])) continue;
                  if (placement.iterations.length !== claim.iterations.length ||
                      !placement.iterations.every((iteration, i) => iteration === claim.iterations[i])) continue;
                  matches.push({ ground: ground.body, placement });
                }
                if (matches.length !== before) break;
              }
            }
            return { failed, matches };
          };
          const upstreamErrors = result.success ? [] : result.errors;
          const upstreamWarnings = result.warnings ?? [];
          const mergeFindings = <T extends IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>>(
            first: readonly T[],
            second: readonly T[],
          ): readonly T[] => {
            const known = new Set(first.map((finding) => JSON.stringify(finding)));
            return [...first, ...second.filter((finding) => !known.has(JSON.stringify(finding)))];
          };
          const seen = new Set<string>();
          const maxPasses = Math.max(
            2,
            replacements.filter((claim) => originalStarts.get(claim.body) === undefined).length + 1,
          );
          let pass = 0;
          while (true) {
            const bodies = [...currentStaging.bodies];
            const nextReplacements: IAutoMovieStagedMotion.IReplacement[] = [];
            const candidateFindings: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
            const participants = new Set<string>();
            let nextPlacementStarts = placementStarts;
            let changed = false;
            const reject = (
              claim: IAutoMovieStagedMotion.IReplacement,
              kind: "reference" | "ambiguous" | "conflict",
              reason: string,
            ): void => {
              const bodyIndex = bodies.findIndex(({ id }) => id === claim.body);
              candidateFindings.push(rigFinding({
                kind,
                segments: ["bodies", bodyIndex < 0 ? claim.body : bodyIndex, "replaces", "path"],
                value: JSON.stringify([claim.path, claim.iterations]),
                expected: "One active ground placement for a unique replacement claim at takeover",
                reason,
                fix: "Keep the replaced placement active at takeover, or remove the claim so the body stands independently.",
              }));
              if (bodyIndex >= 0) {
                const body = bodies[bodyIndex]!;
                const { replaces: _ignored, start: _ignoredStart, ...rest } = body;
                const originalStart = originalStarts.get(claim.body);
                bodies[bodyIndex] = originalStart === undefined ? rest : { ...rest, start: originalStart };
                nextPlacementStarts = nextPlacementStarts?.filter((id) => id !== claim.body);
                participants.add(claim.body);
              }
              changed = true;
            };
            const claimedActive = new Map<string, string>();
            for (const claim of replacements) {
              const motionBody = finalValue.motion.bodies.find(({ id }) => id === claim.body);
              const referenceSecond: number =
                motionBody !== undefined && typeof motionBody.pickup === "number"
                  ? motionBody.pickup
                  : finalValue.motion.interval.start;
              const found = matchActive(claim, referenceSecond);
              if (found.failed) {
                reject(
                  claim,
                  "reference",
                  `An active environment layout could not be compiled, so replacement body "${claim.body}" cannot be resolved at ${referenceSecond} s.`,
                );
                continue;
              }
              if (found.matches.length === 0) {
                reject(
                  claim,
                  "reference",
                  `No active placement ${JSON.stringify(claim.path)} exists at ${referenceSecond} s for replacement body "${claim.body}".`,
                );
                continue;
              }
              if (found.matches.length > 1) {
                reject(
                  claim,
                  "ambiguous",
                  `Several active placements match ${JSON.stringify(claim.path)} at ${referenceSecond} s for replacement body "${claim.body}".`,
                );
                continue;
              }
              const match = found.matches[0]!;
              const key = JSON.stringify([match.ground, match.placement.path, match.placement.iterations]);
              const prior = claimedActive.get(key);
              if (prior !== undefined) {
                reject(
                  claim,
                  "conflict",
                  `The body "${prior}" already replaces this active placement at ${referenceSecond} s.`,
                );
                continue;
              }
              claimedActive.set(key, claim.body);
              const nextClaim: IAutoMovieStagedMotion.IReplacement = {
                ...claim,
                ground: match.ground,
                path: match.placement.path,
                iterations: match.placement.iterations,
              };
              if (JSON.stringify(nextClaim) !== JSON.stringify(claim)) {
                changed = true;
                participants.add(claim.body);
              }
              nextReplacements.push(nextClaim);
              const bodyIndex = bodies.findIndex(({ id }) => id === claim.body);
              if (bodyIndex >= 0) {
                const body = bodies[bodyIndex]!;
                const originalStart = originalStarts.get(claim.body);
                let nextBody = body;
                if (body.replaces) {
                  const nextReplaces = {
                    ...body.replaces,
                    path: match.placement.path,
                    iterations: match.placement.iterations,
                  };
                  if (JSON.stringify(nextReplaces) !== JSON.stringify(body.replaces))
                    nextBody = { ...nextBody, replaces: nextReplaces };
                }
                if (
                  originalStart === undefined &&
                  body.start !== undefined &&
                  !sameRigidFrame(match.placement.frame, body.start.place)
                ) nextBody = { ...nextBody, start: { ...body.start, place: match.placement.frame } };
                if (nextBody !== body) {
                  bodies[bodyIndex] = nextBody;
                  changed = true;
                  participants.add(claim.body);
                }
              }
            }
            if (JSON.stringify(nextReplacements) !== JSON.stringify(replacements)) changed = true;
            if (!changed) break;
            const signature = JSON.stringify({
              starts: bodies.map(({ id, start }) => [id, start?.place ?? null]),
              claims: nextReplacements,
            });
            const participantIds: readonly string[] = participants.size > 0
              ? [...participants]
              : nextReplacements.map(({ body }) => body);
            const firstParticipant = participantIds[0] ?? nextReplacements[0]?.body ?? "";
            const firstParticipantIndex = bodies.findIndex(({ id }) => id === firstParticipant);
            const participantSegments = [
              "bodies", firstParticipantIndex < 0 ? firstParticipant : firstParticipantIndex,
              "replaces", "path",
            ] as const;
            if (seen.has(signature)) {
              extraFindings.push(rigFinding({
                kind: "conflict",
                segments: participantSegments,
                value: participantIds.join(","),
                expected: "Replacement default starts that settle across dependent placements",
                reason: `Replacement default starts form a dependency cycle among bodies ${participantIds.map((id) => `"${id}"`).join(", ")}.`,
                fix: "Make the replaced placement's active frame independent of the replacement body, or give the body an explicit start.",
              }));
              break;
            }
            seen.add(signature);
            if (pass >= maxPasses) {
              extraFindings.push(rigFinding({
                kind: "conflict",
                segments: participantSegments,
                value: participantIds.join(","),
                expected: "Replacement default starts resolved within the dependency chain",
                reason: `Replacement default starts did not settle after the dependency chain among bodies ${participantIds.map((id) => `"${id}"`).join(", ")}.`,
                fix: "Remove the circular placement dependency or give the body an explicit start.",
              }));
              break;
            }
            const nextStaging: IAutoMovieStaging = { ...currentStaging, bodies };
            const replaySupports = resolveRidingSupports?.(context, nextStaging);
            const replay = play(context, undefined, {
              staging: nextStaging,
              continues: normalizedContinues,
              demand,
              ...(nextPlacementStarts?.length ? { placementStarts: nextPlacementStarts } : {}),
              ...(replaySupports?.length ? { ridingSupports: replaySupports } : {}),
            }, attachmentPairs);
            if (replay.value === null) {
              replacements.splice(0, replacements.length, ...nextReplacements);
              placementStarts = nextPlacementStarts;
              currentStaging = nextStaging;
              finalValue = null;
              resultErrors = mergeFindings(upstreamErrors, replay.success ? [] : replay.errors);
              resultWarnings = mergeFindings(upstreamWarnings, replay.warnings ?? []);
              currentAxes = undefined;
              axisFindings = [];
              extraFindings.push(...candidateFindings);
              break;
            }
            replacements.splice(0, replacements.length, ...nextReplacements);
            placementStarts = nextPlacementStarts;
            currentStaging = nextStaging;
            extraFindings.push(...candidateFindings);
            finalValue = replay.value;
            resultErrors = replay.success ? [] : replay.errors;
            resultWarnings = replay.warnings ?? [];
            const applied = applyAxes(finalValue, currentStaging);
            finalValue = applied.value;
            currentAxes = applied.axes;
            axisFindings = applied.axes?.findings ?? [];
            ++pass;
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
        const isReplacementFinding = (
          finding: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>,
        ): boolean =>
          finding.segments[0] === "bodies" &&
          typeof finding.segments[1] === "number" &&
          finding.segments[2] === "replaces";
        const namedErrors = named && !named.success ? named.errors : [];
        const replacementErrors = [
          ...namedErrors.filter(isReplacementFinding),
          ...extraFindings.filter(isReplacementFinding),
        ].sort((a, b) => Number(a.segments[1]) - Number(b.segments[1]));
        const otherNamedErrors = namedErrors.filter((finding) => !isReplacementFinding(finding));
        const otherExtra = extraFindings.filter((finding) => !isReplacementFinding(finding));
        const axisErrors = allAxisFindings.filter((f) => f.severity === "error" && !extraFindings.includes(f));
        const axisWarnings = allAxisFindings.filter((f) => f.severity !== "error" && !extraFindings.includes(f));
        const warnings = [
          ...(named?.warnings ?? []),
          ...resultWarnings,
          ...axisWarnings,
        ];
        const errors = [
          ...otherNamedErrors,
          ...replacementErrors,
          ...resultErrors,
          ...axisErrors,
          ...otherExtra,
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

  type LoadSnapshot = {
    readonly source: AutoMovieKinematicsLoadReading.IPrepareProps | null;
    readonly direct: AutoMovieKinematicsLoadReading.IReader | null;
  };
  let loadReaderRecord: Operation<LoadSnapshot> | undefined;
  const openLoadReader = (): Operation<LoadSnapshot> => (loadReaderRecord ??= props.records.record<
    Request,
    LoadSnapshot,
    AutoMovieStagingFindingKind,
    LoadSnapshot | null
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
        : { staging: timed.staging, schedule: timed.schedule, motion };
      // Keep the fixed occurrence index visible to the store. Bearing work
      // belongs to one instant and must never outlive the request.
      const adopt = source && (context as IWorkspaceContext)[RESERVE_COPY]?.(
        Int32Array.BYTES_PER_ELEMENT * (source.staging.statements.length + motion.relations.length), true,
      );
      const direct = source && AutoMovieKinematicsLoadReading.prepare(source, "occurrences");
      adopt?.(direct?.index?.buffer);
      const reader: LoadSnapshot = { source, direct };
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
  }));

  const prepareLoads = (
    context: IAutoMovieCompilerQueryContext,
    request: Request,
    producer = "staging.prepareLoads",
  ): ReturnType<AutoMovieCompilerStagingCompilation.IPrepareLoads> => {
    const input: Request = withReport(request, baseToleranceOf(context, request));
    const reader = openLoadReader()(context, motionRequestOf(input));
    if (reader.value === null && "id" in request) {
      const found = findStaging(context, request, producer);
      if (!found.success) return found;
    }
    if (!reader.value) return {
      success: false, value: null, errors: reader.success ? [] : reader.errors,
      ...(reader.warnings && { warnings: reader.warnings }),
    };
    // A published reader owns its workspace independently of session lifetime.
    const { source, direct } = reader.value;
    const prepared = source && producer !== "staging.loads"
      ? AutoMovieKinematicsLoadReading.prepare(source) : direct;
    const value: IAutoMovieCompilerStaging.ILoadReader = {
      read: ({ second, side }) => prepared ? prepared.read(second, side) : [],
    };
    return { ...reader, value };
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

function sameRigidFrame(a: IAutoMovieRigidTransform, b: IAutoMovieRigidTransform): boolean {
  return Object.is(a.position.x, b.position.x) &&
    Object.is(a.position.y, b.position.y) &&
    Object.is(a.position.z, b.position.z) &&
    Object.is(a.rotation.x, b.rotation.x) &&
    Object.is(a.rotation.y, b.rotation.y) &&
    Object.is(a.rotation.z, b.rotation.z) &&
    Object.is(a.rotation.w, b.rotation.w);
}
