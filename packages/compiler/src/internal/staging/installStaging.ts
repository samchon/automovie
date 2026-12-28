import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieCompilerStaging,
  IAutoMovieStagedMotion,
  IAutoMovieStagingCompilation,
  IAutoMovieStagingContinuation,
} from "@automovie/interface";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { AutoMovieCompilerRigReading } from "../../services/AutoMovieCompilerRigReading";
import type { ICompilationInput } from "../motion-archive/ICompilationInput";
import { keepCompilation } from "../motion-archive/keepCompilation";
import { locateCompilation } from "../motion-archive/locateCompilation";
import { locateReport } from "../motion-archive/locateReport";
import { recordCompilation } from "../motion-archive/recordCompilation";
import { recordJoin } from "../motion-archive/recordJoin";
import { recordLocated } from "../motion-archive/recordLocated";
import { tellBeside } from "../motion-archive/tellBeside";
import type { IBinding } from "../records/IBinding";
import { createUsePlan } from "../records/createUsePlan";
import { scopedDeclarationKey } from "../records/scopedDeclarationKey";
import { DRAWN_READERS } from "../rig-reading/DRAWN_READERS";
import { isWornBy } from "../rig-reading/isWornBy";
import { sessionRigReaders } from "../rig-reading/sessionRigReaders";
import type { IServiceHost } from "../session/IServiceHost";
import { WORN_RELATIONS } from "../session/WORN_RELATIONS";
import { createPartModelDrawnReader } from "../session/part-model/createPartModelDrawnReader";
import { resolveStagedControls } from "../session/part-model/resolveStagedControls";
import { resolveStagedReport } from "../session/part-model/resolveStagedReport";
import { projectStagingReport } from "../staging-compilation/projectStagingReport";
import { registerPasses } from "../staging-compilation/registerPasses";
import { registerStaging } from "../staging-compilation/registerStaging";
import { tellWorn } from "../staging-compilation/tellWorn";
import { withReport } from "../staging-compilation/withReport";
import type { SkinModel } from "../staging-skins/SkinModel";
import { recordSkins } from "../staging-skins/recordSkins";

/**
 * Register the compilation of stagings and bind it to the requests of a session. The
 * whole compile is one computation, so its answer can come from an earlier process.
 * Motion-only reads (`motion`, `loads`, `prepareLoads`, `skins`) skip staging report
 * generation and share one cached played motion with lazy `report` and `compile`.
 */
export function installStaging(
  registry: IAutoMovieCompilerRegistry,
  { database, identity, generators, openPartModelQueries, hasModelProduct }: IServiceHost,
): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerStaging {
  const records = AutoMovieCompilerRecording.create({ registry });
  const passes = registerPasses(records);
  const { compile, motion, report, loads, prepareLoads } = registerStaging(
    {
      records,
      rig: AutoMovieCompilerRigReading.install({
        records,
        admit: (context, rig) => passes(context).admitRig(rig.id, { rig }),
        readers: sessionRigReaders(generators, () =>
          openPartModelQueries(registry),
        ),
        drawn: {
          ...DRAWN_READERS,
          "part-model": createPartModelDrawnReader(() =>
            openPartModelQueries(registry),
          ),
        },
      }),
      inspect: (context, played) =>
        tellWorn(
          played.bodies,
          { motion: played.motion, timed: played.timed },
          isWornBy(context, WORN_RELATIONS),
        ),
    },
    passes,
    (context, staging) => resolveStagedControls(context, staging, () => openPartModelQueries(registry)),
    (context, staging, asked) => resolveStagedReport(context, staging, asked, () => openPartModelQueries(registry)),
  );
  // Track stagings whose standalone `motion` already ran without a compilation wrapper.
  // When `staging.report` follows `staging.motion`, reuse the warm `played` record and
  // shared `checkedReport` directly without creating/freezing `stagingCompilation.compilation`.
  // When `staging.report` runs cold or after `staging.compile`, share `stagingCompilation.compilation`.
  const motionReady: Set<string> = new Set();
  const compiledReady: Set<string> = new Set();
  const recorded = recordCompilation(records, {
    compile: (context, input) => {
      compiledReady.add(scopedDeclarationKey(input.id, input.scope));
      return compile(context, input);
    },
  });
  const ask = (
    context: IAutoMovieCompilerQueryContext,
    input: ICompilationInput,
  ) =>
    recorded(
      context,
      input.demand?.report === false ? input : withReport(input),
    );
  const askLocated = recordLocated(records, {
    name: "stagingCompilation.located", database, ask, locate: locateCompilation,
  });
  const askLocatedReport = recordLocated(records, {
    name: "stagingCompilation.reportResult",
    database,
    ask: (context, input) => {
      const normalized = withReport(input);
      const key = scopedDeclarationKey(input.id, input.scope);
      return motionReady.has(key) && !compiledReady.has(key)
        ? report(context, normalized)
        : projectStagingReport(recorded, context, normalized);
    },
    locate: locateReport,
  });
  const askMotion = records.record<
    ICompilationInput,
    IAutoMovieStagedMotion,
    AutoMovieStagingFindingKind,
    IAutoMovieStagedMotion | null
  >({
    name: "stagingCompilation.motionResult",
    frozen: true,
    settled: true,
    identity: ({ id, scope }) => scopedDeclarationKey(id, scope),
    compute: (context, input) => {
      const answer = motion(context, input);
      if (answer.value !== null)
        motionReady.add(scopedDeclarationKey(input.id, input.scope));
      return answer;
    },
  });
  const solve = recordSkins(
    records,
    askMotion,
    (target) => hasModelProduct(target, "fit"),
  );
  const join = recordJoin(records);
  const REPORT_PLAN = createUsePlan({
    entries: [
      { query: "stagingCompilation.played", uses: 1 },
      { query: "stagingCompilation.checkedReport", uses: 1 },
      { query: "stagingCompilation.compilation", uses: 1 },
    ],
  });
  return (request) => {
    const lay = ({
      staging,
    }: IAutoMovieCompilerStaging.IRequest): IAutoMovieCompilerRequest =>
      typeof staging === "object" && "type" in staging
        ? request.with(staging)
        : request;
    /** Read what is compiled, and what is wrong with the join that was handed over. */
    const open = (
      context: IAutoMovieCompilerQueryContext,
      { staging, continues, demand }: IAutoMovieCompilerStaging.IRequest,
    ): {
      readonly input: ICompilationInput;
      readonly told: ReturnType<typeof join>["findings"];
    } => {
      const { id, scope = [] } = select(staging);
      const { state, findings } = join(context, continues);
      const raw: ICompilationInput = {
        id,
        scope,
        continues: state,
        ...(demand && { demand }),
      };
      if (demand?.tolerance === undefined) return { input: raw, told: findings };
      const base = context.member("staging", id, scope)?.field("tolerance")?.value;
      const stripped = withReport(raw, base);
      return {
        input:
          demand.report === false
            ? { ...stripped, demand: { ...(stripped.demand ?? {}), report: false } }
            : stripped,
        told: findings,
      };
    };
    return {
      compile(props) {
        const answer = lay(props).run({ selection: select(props.staging) }, (
          context,
        ) => {
          const { input, told } = open(context, props);
          return tellBeside(
            askLocated(context, input.demand?.report === false ? input : withReport(input)),
            told,
          );
        });
        if (!answer.value || !props.continues) return answer;
        return { ...answer, value: continuedCompilation(answer.value, props.continues) };
      },
      motion(props) {
        const answer = lay(props).run({ selection: select(props.staging) }, (
          context,
        ) => {
          const { input, told } = open(context, props);
          return tellBeside(askMotion(context, withReport(input)), told);
        });
        if (!answer.value || !props.continues) return answer;
        return { ...answer, value: continuedMotion(answer.value, props.continues) };
      },
      report(props) {
        const bound = lay(props);
        const run: IAutoMovieCompilerRequest["run"] =
          REPORT_PLAN !== undefined && "withPlan" in bound.run
            ? (bound.run as IBinding).withPlan(REPORT_PLAN)
            : bound.run;
        return run({ selection: select(props.staging) }, (
          context,
        ) => {
          const { input, told } = open(context, props);
          return tellBeside(askLocatedReport(context, withReport(input)), told);
        });
      },
      prepareLoads(props) {
        return lay(props).run({ selection: select(props.staging) }, (
          context,
        ) => {
          const { input, told } = open(context, props);
          return tellBeside(prepareLoads(context, input), told);
        });
      },
      async keep(props, storage) {
        const { id, scope = [] } = select(props.staging);
        const answer = await keepCompilation({
          database,
          identity,
          request: lay(props),
          staging: { id, scope },
          open: (context) => open(context, props),
          compile: ask,
          storage,
        });
        if (!answer.value || !props.continues) return answer;
        const compilation = continuedCompilation(answer.value.compilation, props.continues);
        return { ...answer, value: { ...answer.value, compilation } };
      },
      loads(props) {
        const { second, side } = props;
        return lay(props).run({ selection: select(props.staging) }, (
          context,
        ) => {
          const { input, told } = open(context, props);
          return tellBeside(loads(context, { ...input, second, side }), told);
        });
      },
      skins(props) {
        const { body, model, interval } = props;
        const laid: IAutoMovieCompilerRequest = lay(props);
        const local = typeof model === "object" && "type" in model
          ? model
          : undefined;
        return (local ? laid.with(local) : laid).run(
          { selection: select(props.staging) },
          (context) => {
            const { input: staging, told } = open(context, props);
            return tellBeside(
              solve(context, { staging: withReport(staging), body, model: nameModel(model), interval }),
              told,
            );
          },
        );
      },
    };
  };
}

/** Attach the caller's picture history after reading the answer, including a restored one. */
function continuedCompilation(
  compilation: IAutoMovieStagingCompilation,
  from: IAutoMovieStagingContinuation,
): IAutoMovieStagingCompilation {
  const motion = continuedMotion(compilation.motion, from);
  return motion === compilation.motion ? compilation : { ...compilation, motion };
}

/** Use the same effective second as the left-hand state read by the join. */
function continuedMotion(
  current: IAutoMovieStagedMotion,
  { motion, second }: IAutoMovieStagingContinuation,
): IAutoMovieStagedMotion {
  if (!current.carried) return current;
  const { start, end } = motion.interval;
  return {
    ...current,
    history: {
      motion,
      second: second >= start ? Math.min(second, end) : start,
      bodies: current.carried,
    },
  };
}

/** Name a model without the places and the content of its declaration. */
function nameModel(
  model: IAutoMovieCompilerStaging.ISkinRequest["model"],
): SkinModel {
  if (typeof model === "string") return model;
  if (!("target" in model))
    return { target: model.type, id: model.id } as SkinModel;
  const { target, id, scope } = model;
  return { target, id, ...(scope && { scope }) } as SkinModel;
}

function select(
  staging: IAutoMovieCompilerStaging.IRequest["staging"],
): IAutoMovieCompilerSelection<"staging"> {
  if (typeof staging === "string") return { target: "staging", id: staging };
  return "target" in staging ? staging : { target: "staging", id: staging.id };
}
