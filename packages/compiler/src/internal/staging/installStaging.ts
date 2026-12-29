import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";
import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieCompilerStaging,
  IAutoMovieEnvironmentDeclaration,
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
import { checkStagedEnvironmentLimits } from "../session/part-model/checkStagedEnvironmentLimits";
import { createPartModelDrawnReader } from "../session/part-model/createPartModelDrawnReader";
import { resolveStagingRidingSupports } from "../session/part-model/resolveStagingRidingSupports";
import { resolveStagedControls } from "../session/part-model/resolveStagedControls";
import { resolveStagedReport } from "../session/part-model/resolveStagedReport";
import { projectStagingReport } from "../staging-compilation/projectStagingReport";
import { evaluateEnvironmentAxisChanges } from "../staging-compilation/evaluateEnvironmentAxisChanges";
import { registerPasses } from "../staging-compilation/registerPasses";
import { registerStaging } from "../staging-compilation/registerStaging";
import { resolveStagingWater } from "../staging-compilation/resolveStagingWater";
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
  {
    database,
    identity,
    generators,
    openPartModelQueries,
    hasModelProduct,
    readPartSceneRidingSupports,
    waters,
  }: IServiceHost,
): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerStaging {
  const records = AutoMovieCompilerRecording.create({ registry });
  const passes = registerPasses(records);
  // Transient active request environment bound synchronously around staging calls so cached
  // `played` evaluation can compile D2 switched environment layouts with zero extra reads on
  // warm hits or stagings without `set` changes.
  let activeRequest: IAutoMovieCompilerRequest | undefined;
  const withActiveStagingRequest = <T>(
    request: IAutoMovieCompilerRequest,
    fn: () => T,
  ): T => {
    const previous = activeRequest;
    activeRequest = request;
    try {
      return fn();
    } finally {
      activeRequest = previous;
    }
  };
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
    (context, staging) => {
      const controls = resolveStagedControls(context, staging, () => openPartModelQueries(registry));
      if (!controls.success && controls.value === null) return controls;
      const afterControls = controls.value ?? staging;
      const watered = resolveStagingWater(
        afterControls,
        (id) => {
          const request = activeRequest;
          if (!request) return undefined;
          const node = context.member("environment", id);
          if (!node) return undefined;
          // Track the declaring rows even when the environment reuses a warm layout.
          void node.field("entries")?.value;
          void node.field("frame")?.value;
          void node.field("choices")?.value;
          void node.field("space")?.value;
          // Install the family lazily before using its private reader for this session.
          void request.environment;
          return waters?.read?.(request, id);
        },
      );
      if (watered.success && controls.success && !(watered.warnings?.length) && !(controls.warnings?.length)) {
        return watered;
      }
      const errors = [
        ...(controls.success ? [] : controls.errors),
        ...(watered.success ? [] : watered.errors),
      ];
      const warnings = [
        ...(controls.warnings ?? []),
        ...(watered.warnings ?? []),
      ];
      const beside = warnings.length > 0 ? { warnings } : {};
      return errors.length === 0 && watered.value !== null
        ? { success: true, value: watered.value, ...beside }
        : { success: false, value: watered.value, errors, ...beside };
    },
    (context, staging, asked) => resolveStagedReport(context, staging, asked, () => openPartModelQueries(registry)),
    (context, staging, motionValue, continuesState, timed) => {
      const env = activeRequest?.environment;
      if (!env) return undefined;
      const outcome = evaluateEnvironmentAxisChanges({
        staging,
        timed,
        motion: motionValue,
        continues: continuesState,
        readEnvironment: (envId, envScope) => readEnvironmentDecl(context, envId, envScope),
        compileEnvironment: (decl) => env.compile(decl),
        collisionWorld: (layout) => env.collisionWorld(layout).value,
      });
      const updatedMotion: IAutoMovieStagedMotion =
        outcome.states !== undefined
          ? { ...motionValue, environmentStates: outcome.states }
          : motionValue;
      const limits = checkStagedEnvironmentLimits(
        context, staging, updatedMotion, () => openPartModelQueries(registry),
        (id, scope) => readEnvironmentDecl(context, id, scope),
      );
      return { motion: updatedMotion, findings: [...outcome.findings, ...limits] };
    },
    (context, staging) => {
      const scoped = readPartSceneRidingSupports?.(staging.id);
      if (scoped !== undefined) return scoped;
      return resolveStagingRidingSupports({
        staging,
        readEnvironment: (envId, envScope) =>
          readEnvironmentDecl(context, envId, envScope),
        resolveSpace: (space) =>
          openPartModelQueries(registry).space(context, {
            space,
            replaced: [],
          }).value,
      });
    },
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
      { query: "stagingCompilation.playedContent", uses: 2 },
      { query: "stagingCompilation.checkedReport", uses: 1 },
      { query: "stagingCompilation.checkedReportContent", uses: 1 },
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
    // Rebind the staging request while evaluating nested environment products.
    return {
      compile(props) {
        const bound = lay(props);
        const answer = withActiveStagingRequest(bound, () =>
          bound.run({ selection: select(props.staging) }, (
            context,
          ) => {
            const { input, told } = open(context, props);
            return tellBeside(
              askLocated(context, input.demand?.report === false ? input : withReport(input)),
              told,
            );
          }),
        );
        if (!answer.value || !props.continues) return answer;
        return { ...answer, value: continuedCompilation(answer.value, props.continues) };
      },
      motion(props) {
        const bound = lay(props);
        const answer = withActiveStagingRequest(bound, () =>
          bound.run({ selection: select(props.staging) }, (
            context,
          ) => {
            const { input, told } = open(context, props);
            return tellBeside(askMotion(context, withReport(input)), told);
          }),
        );
        if (!answer.value || !props.continues) return answer;
        return { ...answer, value: continuedMotion(answer.value, props.continues) };
      },
      report(props) {
        const bound = lay(props);
        const run: IAutoMovieCompilerRequest["run"] =
          REPORT_PLAN !== undefined && "withPlan" in bound.run
            ? (bound.run as IBinding).withPlan(REPORT_PLAN)
            : bound.run;
        return withActiveStagingRequest(bound, () =>
          run({ selection: select(props.staging) }, (
            context,
          ) => {
            const { input, told } = open(context, props);
            return tellBeside(askLocatedReport(context, withReport(input)), told);
          }),
        );
      },
      prepareLoads(props) {
        const bound = lay(props);
        return withActiveStagingRequest(bound, () =>
          bound.run({ selection: select(props.staging) }, (
            context,
          ) => {
            const { input, told } = open(context, props);
            return tellBeside(prepareLoads(context, input), told);
          }),
        );
      },
      async keep(props, storage) {
        const bound = lay(props);
        const { id, scope = [] } = select(props.staging);
        const answer = await keepCompilation({
          database,
          identity,
          request: bound,
          staging: { id, scope },
          open: (context) => open(context, props),
          compile: (context, input) => withActiveStagingRequest(bound, () => ask(context, input)),
          storage,
        });
        if (!answer.value || !props.continues) return answer;
        const compilation = continuedCompilation(answer.value.compilation, props.continues);
        return { ...answer, value: { ...answer.value, compilation } };
      },
      loads(props) {
        const bound = lay(props);
        const { second, side } = props;
        return withActiveStagingRequest(bound, () =>
          bound.run({ selection: select(props.staging) }, (
            context,
          ) => {
            const { input, told } = open(context, props);
            return tellBeside(loads(context, { ...input, second, side }), told);
          }),
        );
      },
      skins(props) {
        const { body, model, interval } = props;
        const laid: IAutoMovieCompilerRequest = lay(props);
        const local = typeof model === "object" && "type" in model
          ? model
          : undefined;
        const bound = local ? laid.with(local) : laid;
        return withActiveStagingRequest(bound, () =>
          bound.run(
            { selection: select(props.staging) },
            (context) => {
              const { input: staging, told } = open(context, props);
              return tellBeside(
                solve(context, { staging: withReport(staging), body, model: nameModel(model), interval }),
                told,
              );
            },
          ),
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

function detachEnvironmentData(
  input: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentDeclaration>,
): IAutoMovieEnvironmentDeclaration;
function detachEnvironmentData(input: unknown): unknown {
  return AutoMovieGeometryPlainContentOperations.copyPlainContent(input);
}

function readEnvironmentDecl(
  context: IAutoMovieCompilerQueryContext,
  id: string,
  scope?: readonly IAutoMovieCompilerOwner[],
): IAutoMovieEnvironmentDeclaration | undefined {
  const node = context.member("environment", id, scope);
  if (!node) return undefined;
  const entries = node.field("entries")?.value;
  if (!entries) return undefined;
  const axes = node.field("axes")?.value;
  const choices = node.field("choices")?.value;
  const couplings = node.field("couplings")?.value;
  const lightSets = node.field("lightSets")?.value;
  const seed = node.field("seed")?.value;
  const frame = node.field("frame")?.value;
  const space = node.field("space")?.value;
  const controlLimits = node.field("controlLimits")?.value;
  const sights = node.field("sights")?.value;
  const openings = node.field("openings")?.value;
  const links = node.field("links")?.value;
  const data: IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentDeclaration> = {
    type: "environment",
    id: node.id,
    entries,
    ...(axes ? { axes } : {}),
    ...(choices ? { choices } : {}),
    ...(couplings ? { couplings } : {}),
    ...(lightSets ? { lightSets } : {}),
    ...(seed !== undefined ? { seed } : {}),
    ...(frame ? { frame } : {}),
    ...(space ? { space } : {}),
    ...(controlLimits ? { controlLimits } : {}),
    ...(sights ? { sights } : {}),
    ...(openings ? { openings } : {}),
    ...(links ? { links } : {}),
  };
  return detachEnvironmentData(data);
}

function select(
  staging: IAutoMovieCompilerStaging.IRequest["staging"],
): IAutoMovieCompilerSelection<"staging"> {
  if (typeof staging === "string") return { target: "staging", id: staging };
  return "target" in staging ? staging : { target: "staging", id: staging.id };
}
