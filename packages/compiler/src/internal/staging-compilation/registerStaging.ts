import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerStaging,
  IAutoMovieStaging,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import {
  AutoMovieKinematicsFindingPlacing,
  AutoMovieKinematicsLoadReading,
  AutoMovieKinematicsStagingPlaying,
  AutoMovieKinematicsStepPlaying,
} from "@automovie/kinematics";

import type { AutoMovieCompilerStagingCompilation as Compilation } from "../../services/AutoMovieCompilerStagingCompilation";
import { registerPasses } from "./registerPasses";

/** Register the common passes. Each caller binds its own compilation key. */
export function registerStaging(
  props: Compilation.IProps,
  installed?: ReturnType<typeof registerPasses>,
  resolve?: (
    context: IAutoMovieCompilerQueryContext,
    staging: IAutoMovieStaging,
  ) => IAutoMovieStagingResult<IAutoMovieStaging>,
): Omit<Compilation.IOperations, "report"> {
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
  const motionRequestOf = ({
    staging,
    continues,
    demand,
  }: Compilation.IRequest): Compilation.IRequest => {
    const bareStaging: IAutoMovieStaging = stripReport(staging);
    if (demand === undefined)
      return { staging: bareStaging, ...(continues && { continues }) };
    const { report: _report, ...rest } = demand;
    const hasMotionDemand: boolean = Object.keys(rest).length > 0;
    return {
      staging: bareStaging,
      ...(continues && { continues }),
      ...(hasMotionDemand ? { demand: rest } : {}),
    };
  };
  const played = props.records.record<
    Compilation.IRequest,
    AutoMovieKinematicsStagingPlaying.IPlayed,
    AutoMovieStagingFindingKind,
    AutoMovieKinematicsStagingPlaying.IPlayed | null
  >({
    name: "stagingCompilation.played",
    opaque: true,
    identity: ({ staging }) => staging.id,
    compute: (context, { staging, continues, demand }, before) =>
      AutoMovieKinematicsStepPlaying.tell(staging.id, "compile", null, () => {
        const named = resolve?.(context, staging);
        if (named && !named.success) return named;
        return AutoMovieKinematicsStagingPlaying.play({
          before,
          passes: passes(context),
          staging: named?.value ?? staging,
          continues: continues ?? null,
          demand,
          rig: (reference, options) => props.rig(context, reference, options),
          inspect: props.inspect
            ? (played) => props.inspect!(context, played)
            : undefined,
        });
      }),
  });

  const loadReader = props.records.record<
    Compilation.IRequest,
    IAutoMovieCompilerStaging.ILoadReader,
    AutoMovieStagingFindingKind,
    IAutoMovieCompilerStaging.ILoadReader | null
  >({
    name: "stagingCompilation.loadReader",
    opaque: true,
    identity: ({ staging }) => staging.id,
    compute: (context, request) => {
      const drawn = played(context, motionRequestOf(request));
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
        timed === undefined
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

  const buildCompilation = (
    context: IAutoMovieCompilerQueryContext,
    request: Compilation.IRequest,
  ): IAutoMovieStagingResult<
    IAutoMovieStagingCompilation,
    IAutoMovieStagingCompilation | null
  > => {
    const drawn = played(context, motionRequestOf(request));
    if (drawn.value === null)
      return {
        success: false,
        value: null,
        errors: drawn.success ? [] : drawn.errors,
        ...(drawn.warnings && { warnings: drawn.warnings }),
      };
    const { motion, reportBasis } = drawn.value;
    const authoredReport: IAutoMovieStaging["report"] = request.staging.report;
    if (request.demand?.report === false) {
      const baseStaging = reportBasis.type === "played"
        ? reportBasis.timed.staging
        : reportBasis.staging;
      const staging = withAuthoredReport(baseStaging, authoredReport);
      const compilation: IAutoMovieStagingCompilation = {
        motion,
        report: AutoMovieKinematicsStepPlaying.untested(staging, motion),
      };
      return drawn.success
        ? { ...drawn, value: compilation }
        : { ...drawn, value: compilation };
    }
    const reportTarget: AutoMovieKinematicsStagingPlaying.IPlayed =
      reportBasis.type === "played"
        ? {
            ...drawn.value,
            reportBasis: {
              ...reportBasis,
              timed: {
                ...reportBasis.timed,
                staging: withAuthoredReport(
                  reportBasis.timed.staging,
                  authoredReport,
                ),
              },
            },
          }
        : {
            ...drawn.value,
            reportBasis: {
              ...reportBasis,
              staging: withAuthoredReport(reportBasis.staging, authoredReport),
            },
          };
    const reported: AutoMovieKinematicsStagingPlaying.IReported =
      AutoMovieKinematicsStagingPlaying.report(passes(context), reportTarget);
    const all = AutoMovieKinematicsFindingPlacing.distinct([
      ...AutoMovieKinematicsFindingPlacing.read(drawn),
      ...reported.findings,
    ]);
    const errors = all.filter(({ severity }) => severity === "error");
    const warnings = all.filter(({ severity }) => severity !== "error");
    const beside = warnings.length === 0 ? {} : { warnings };
    const compilation: IAutoMovieStagingCompilation = {
      motion,
      report: reported.report,
    };
    return errors.length === 0
      ? { success: true, value: compilation, ...beside }
      : { success: false, value: compilation, errors, ...beside };
  };

  return {
    compile: buildCompilation,
    motion: (context, request) => {
      const drawn = played(context, motionRequestOf(request));
      return drawn.success
        ? { ...drawn, value: drawn.value.motion }
        : { ...drawn, value: drawn.value && drawn.value.motion };
    },
    prepareLoads: (context, request) =>
      loadReader(context, motionRequestOf(request)),
    loads: (context, request) => {
      const reader = loadReader(context, motionRequestOf(request));
      if (reader.value === null)
        return {
          success: false,
          value: null,
          errors: reader.success ? [] : reader.errors,
          ...(reader.warnings && { warnings: reader.warnings }),
        };
      const values = reader.value.read({
        second: request.second,
        side: request.side,
      });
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
