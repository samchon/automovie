import type {
  AutoMovieStagingFindingKind,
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
  IAutoMovieTolerance,
} from "@automovie/interface";
import {
  AutoMovieKinematicsFindingPlacing,
  AutoMovieKinematicsLoadReading,
  AutoMovieKinematicsStagingPlaying,
  AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";

import type { AutoMovieCompilerStagingCompilation as Compilation } from "../../services/AutoMovieCompilerStagingCompilation";
import type { ICompilationInput } from "../motion-archive/ICompilationInput";
import { findStaging } from "../motion-archive/findStaging";
import { equalValues } from "../records/equalValues";
import { scopedDeclarationKey } from "../records/scopedDeclarationKey";
import { readStaging } from "../staging/readStaging";
import { registerPasses } from "./registerPasses";
import { withReport } from "./withReport";

type Request = Compilation.IRequest | ICompilationInput;
type PlayedRequest = Request & {
  readonly reportSeeds?: readonly NonNullable<IAutoMovieStaging["report"]>[number][];
};

type Operation<Value, Input = Request> = (
  context: IAutoMovieCompilerQueryContext,
  input: Input,
) => IAutoMovieStagingResult<Value, Value | null>;

/** Register the common passes. Each caller binds its own compilation key. */
export function registerStaging(
  props: Compilation.IProps,
  installed?: ReturnType<typeof registerPasses>,
  resolve?: (
    context: IAutoMovieCompilerQueryContext,
    staging: IAutoMovieStaging,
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
  ) => {
    readonly motion: IAutoMovieStagedMotion;
    readonly findings: readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[];
  } | undefined,
): {
  readonly compile: Operation<IAutoMovieStagingCompilation>;
  readonly motion: Operation<IAutoMovieStagedMotion>;
  readonly report: Operation<IAutoMovieStagingReport>;
  readonly prepareLoads: Operation<IAutoMovieCompilerStaging.ILoadReader>;
  readonly loads: Operation<readonly (IAutoMovieStagedLoad | null)[], Request & Pick<Compilation.ILoadRequest, "second" | "side">>;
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
  const motionRequestOf = (
    context: IAutoMovieCompilerQueryContext,
    request: Request,
  ): Request => {
    const base: IAutoMovieTolerance | undefined = baseToleranceOf(context, request);
    if ("id" in request) return withReport(request, base);
    const { staging, continues, demand } = request;
    return withReport(
      {
        staging: stripReport(staging),
        ...(continues && { continues }),
        ...(demand && { demand }),
      },
      base,
    );
  };
  const identity = (request: Request): string => "id" in request
    ? scopedDeclarationKey(request.id, request.scope)
    : request.staging.id;

  // Bounded per-session revision retention for `played` and `checkedReport` so an exact
  // revert (`A -> B -> A`) of a declaration-referenced staging reuses the prior played motion
  // and checked report with zero `playLegs`, `solvePose`, `checkBase`, `measureClearances` or
  // `reportStaging` recomputation, while replaying every rig/inspect dependency on `context`
  // so subsequent edits invalidate cleanly and ordered findings stay exact.
  const MAX_RETAINED_PER_UNIT = 2;
  const MAX_RETAINED_TOTAL = 8;
  interface IRetainedRigCall {
    readonly reference: Parameters<Compilation.IProps["rig"]>[1];
    readonly options: Parameters<Compilation.IProps["rig"]>[2];
    readonly answer: ReturnType<Compilation.IProps["rig"]>;
  }
  interface IRetainedPlayed {
    readonly unit: string;
    readonly resolvedStaging: IAutoMovieStaging;
    readonly continues: IAutoMovieStagedState | null;
    readonly demand: Compilation.IRequest["demand"];
    readonly rigs: readonly IRetainedRigCall[];
    readonly inspectInput: AutoMovieKinematicsStagingPlaying.ISeen | undefined;
    readonly inspectFindings: readonly AutoMovieKinematicsStepPlaying.IFinding[];
    readonly playResult: IAutoMovieStagingResult<
      AutoMovieKinematicsStagingPlaying.IPlayed,
      AutoMovieKinematicsStagingPlaying.IPlayed | null
    >;
  }
  interface IRetainedReport {
    readonly unit: string;
    readonly playedValue: AutoMovieKinematicsStagingPlaying.IPlayed;
    readonly effectiveReport: IAutoMovieStaging["report"];
    readonly rawReported: AutoMovieKinematicsStagingPlaying.IReported;
  }
  const retainedPlayed: IRetainedPlayed[] = [];
  const retainedReports: IRetainedReport[] = [];

  const rememberEntry = <Entry extends { readonly unit: string }>(
    list: Entry[],
    entry: Entry,
  ): void => {
    const existingIndex = list.indexOf(entry);
    if (existingIndex >= 0) list.splice(existingIndex, 1);
    list.push(entry);
    let unitCount = 0;
    for (let i = list.length - 1; i >= 0; --i) {
      if (list[i]!.unit !== entry.unit) continue;
      ++unitCount;
      if (unitCount > MAX_RETAINED_PER_UNIT) list.splice(i, 1);
    }
    while (list.length > MAX_RETAINED_TOTAL) list.shift();
  };

  const sameFindings = (
    a: readonly unknown[] | undefined,
    b: readonly unknown[] | undefined,
  ): boolean => {
    const left = a ?? [];
    const right = b ?? [];
    if (left === right) return true;
    if (left.length !== right.length) return false;
    for (let i = 0; i < left.length; ++i) {
      if (left[i] !== right[i] && !equalValues(left[i], right[i])) return false;
    }
    return true;
  };

  const sameRigAnswer = (
    a: ReturnType<Compilation.IProps["rig"]>,
    b: ReturnType<Compilation.IProps["rig"]>,
  ): boolean => {
    if (a === b) return true;
    if (a.success !== b.success) return false;
    if (a.value !== b.value && !equalValues(a.value, b.value)) return false;
    if (!sameFindings(a.success ? undefined : a.errors, b.success ? undefined : b.errors)) return false;
    return sameFindings(a.warnings, b.warnings);
  };

  // A session tracks the selected rows here. Neither a load sample nor another
  // product needs to read and encode them again to ask for this play.
  const played = props.records.record<
    PlayedRequest,
    AutoMovieKinematicsStagingPlaying.IPlayed,
    AutoMovieStagingFindingKind,
    AutoMovieKinematicsStagingPlaying.IPlayed | null
  >({
    name: "stagingCompilation.played",
    opaque: true,
    borrowable: true,
    identity,
    compute: (context, request, before) => {
      const { continues, demand, reportSeeds } = request;
      let staging: IAutoMovieStaging;
      if ("id" in request) {
        const found = findStaging(context, request, "staging.motion");
        if (!found.success) return found;
        staging = readStaging(found.value, false);
      } else staging = request.staging;
      if (reportSeeds && reportSeeds.length > 0)
        staging = { ...staging, report: reportSeeds };
      return AutoMovieKinematicsStepPlaying.tell(staging.id, "compile", null, () => {
        const named = resolve?.(context, staging);
        if (named && !named.success && named.value === null)
          return {
            success: false,
            value: null,
            errors: named.errors,
            ...(named.warnings ? { warnings: named.warnings } : {}),
          };
        const resolvedStaging = named?.value ?? staging;
        const unit = identity(request);
        const normalizedContinues = continues ?? null;

        let result: IAutoMovieStagingResult<
          AutoMovieKinematicsStagingPlaying.IPlayed,
          AutoMovieKinematicsStagingPlaying.IPlayed | null
        > | undefined;
        for (let i = retainedPlayed.length - 1; i >= 0; --i) {
          const cand = retainedPlayed[i]!;
          if (cand.unit !== unit) continue;
          if (
            !equalValues(cand.resolvedStaging, resolvedStaging) ||
            !equalValues(cand.continues, normalizedContinues) ||
            !equalValues(cand.demand, demand)
          ) {
            continue;
          }
          let rigsMatch = true;
          for (let r = 0; r < cand.rigs.length; ++r) {
            const recorded = cand.rigs[r]!;
            const currentRig = props.rig(context, recorded.reference, recorded.options);
            if (!sameRigAnswer(currentRig, recorded.answer)) {
              rigsMatch = false;
              break;
            }
          }
          if (!rigsMatch) continue;
          if (props.inspect !== undefined && cand.inspectInput !== undefined) {
            const currentInspect = props.inspect(context, cand.inspectInput);
            if (!sameFindings(currentInspect, cand.inspectFindings)) continue;
          }
          rememberEntry(retainedPlayed, cand);
          result = cand.playResult;
          break;
        }

        if (result === undefined) {
          const rigCalls: IRetainedRigCall[] = [];
          let inspectInput: AutoMovieKinematicsStagingPlaying.ISeen | undefined;
          let inspectFindings: readonly AutoMovieKinematicsStepPlaying.IFinding[] = [];
          result = AutoMovieKinematicsStagingPlaying.play({
            before,
            passes: passes(context),
            staging: resolvedStaging,
            continues: normalizedContinues,
            demand,
            rig: (reference, options) => {
              const answer = props.rig(context, reference, options);
              rigCalls.push({ reference, options, answer });
              return answer;
            },
            inspect: props.inspect
              ? (seen) => {
                  inspectInput = seen;
                  const out = props.inspect!(context, seen);
                  inspectFindings = out;
                  return out;
                }
              : undefined,
          });
          rememberEntry(retainedPlayed, {
            unit,
            resolvedStaging,
            continues: normalizedContinues,
            demand,
            rigs: rigCalls,
            inspectInput,
            inspectFindings,
            playResult: result,
          });
        }

        let finalValue = result.value;
        let axisFindings: readonly IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[] = [];
        if (finalValue !== null && resolveEnvironmentAxes) {
          const hasSets: boolean = resolvedStaging.statements.some((s) => s.type === "set");
          const hasInherited: boolean =
            continues?.environmentStates !== undefined &&
            Object.keys(continues.environmentStates).length > 0;
          if (hasSets || hasInherited) {
            const axes = resolveEnvironmentAxes(context, resolvedStaging, finalValue.motion, continues);
            if (axes) {
              if (axes.motion !== finalValue.motion) {
                finalValue = { ...finalValue, motion: axes.motion };
              }
              axisFindings = axes.findings;
            }
          }
        }
        const axisErrors = axisFindings.filter((f) => f.severity === "error");
        const axisWarnings = axisFindings.filter((f) => f.severity !== "error");
        const warnings = [
          ...(named?.warnings ?? []),
          ...(result.warnings ?? []),
          ...axisWarnings,
        ];
        const errors = [
          ...(named && !named.success ? named.errors : []),
          ...(result.success ? [] : result.errors),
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
      const prepared: AutoMovieKinematicsLoadReading.IReader | null =
        timed === undefined || motion.relations.length === 0
          ? null
          : AutoMovieKinematicsLoadReading.prepare({
              ...timed,
              motion,
            });
      const reader: IAutoMovieCompilerStaging.ILoadReader = {
        read: ({ second, side }) =>
          prepared === null ? [] : prepared.read(second, side),
      };
      // Expose the retained played staging via a private symbol so opaque byte
      // accounting charges its buffers and shares owners with `played`.
      Object.defineProperty(reader, LOAD_SOURCE, {
        value,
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
  ): ReturnType<Compilation.IPrepareLoads> => {
    const reader = loadReader(context, motionRequestOf(context, request));
    if (reader.value === null && "id" in request) {
      const found = findStaging(context, request, producer);
      if (!found.success) return found;
    }
    return reader;
  };

  const playedRequestOf = (
    context: IAutoMovieCompilerQueryContext,
    request: Request,
    authoredReport: IAutoMovieStaging["report"],
  ): PlayedRequest => {
    const basePlayedRequest = motionRequestOf(context, request);
    const reportSeeds =
      request.demand?.report !== false &&
      request.demand?.outputs !== undefined &&
      authoredReport !== undefined
        ? authoredReport.filter(
            (part) => typeof part !== "string" && part.type === "contact-sampling",
          )
        : undefined;
    return reportSeeds && reportSeeds.length > 0
      ? { ...basePlayedRequest, reportSeeds }
      : basePlayedRequest;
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
    const drawn = played(context, playedRequestOf(context, request, authoredReport));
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
      const report = AutoMovieKinematicsStepPlaying.untested(staging, motion);
      handoff.built = { report, motion };
      return drawn.success
        ? { ...drawn, value: report }
        : { ...drawn, value: report };
    }
    const bound = authoredReport && resolveReport?.(context, baseStaging.staging, authoredReport);
    const effectiveReport = bound?.requests ?? authoredReport;
    const unit = identity(request);
    let result: AutoMovieKinematicsStagingPlaying.IReported | undefined;
    for (let i = retainedReports.length - 1; i >= 0; --i) {
      const cand = retainedReports[i]!;
      if (cand.unit !== unit) continue;
      if (cand.playedValue !== drawn.value) continue;
      if (!equalValues(cand.effectiveReport, effectiveReport)) continue;
      rememberEntry(retainedReports, cand);
      result = cand.rawReported;
      break;
    }
    if (result === undefined) {
      const staging = withAuthoredReport(baseStaging, effectiveReport);
      result = AutoMovieKinematicsStagingPlaying.report(passes(context), {
        ...drawn.value,
        reportBasis: reportBasis.type === "played"
          ? { ...reportBasis, timed: { ...reportBasis.timed, staging } }
          : { ...reportBasis, staging },
      });
      rememberEntry(retainedReports, {
        unit,
        playedValue: drawn.value,
        effectiveReport,
        rawReported: result,
      });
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

  return {
    compile: (context, request) => {
      const base: IAutoMovieTolerance | undefined = baseToleranceOf(context, request);
      const stripped = withReport(request, base);
      const normalized = request.demand?.report === false
        ? { ...stripped, demand: { ...(stripped.demand ?? {}), report: false } }
        : stripped;
      const priorBuilt = handoff.built;
      handoff.built = undefined;
      let checked: ReturnType<typeof checkedReport>;
      let captured: ReturnType<typeof readBuilt>;
      try {
        checked = checkedReport(context, normalized);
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
        const drawn = played(context, playedRequestOf(context, request, authoredReport));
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
        return checkedReport(context, withReport(request, baseToleranceOf(context, request)));
      } finally {
        handoff.built = priorBuilt;
      }
    },
    motion: (context, request) => {
      const drawn = played(context, motionRequestOf(context, request));
      return drawn.success
        ? { ...drawn, value: drawn.value.motion }
        : { ...drawn, value: drawn.value && drawn.value.motion };
    },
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

/** Attach the retained playback to its reader for opaque byte accounting. */
const LOAD_SOURCE: unique symbol = Symbol("loadSource");
