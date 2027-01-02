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
import { AutoMovieKinematicsRigMaking } from "@automovie/kinematics";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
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
import { isWornBy } from "../rig-reading/isWornBy";
import { installRigReading } from "../rig-reading/installRigReading";
import { sessionRigReaders } from "../rig-reading/sessionRigReaders";
import type { IServiceHost } from "../session/IServiceHost";
import { checkStagedEnvironmentLimits } from "../session/part-model/checkStagedEnvironmentLimits";
import { resolveStagingRidingSupports } from "../session/part-model/resolveStagingRidingSupports";
import { resolveStagedControls } from "../session/part-model/resolveStagedControls";
import { resolveStagedReplacements } from "../session/part-model/resolveStagedReplacements";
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
import { hasOnlyMotion } from "./hasOnlyMotion";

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
    kinds,
    openPartModelQueries,
    hasModelProduct,
    readPartSceneRidingSupports,
    waters,
  }: IServiceHost,
): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerStaging {
  const bindings = sessionRigReaders(kinds, () => openPartModelQueries(registry));
  const records = AutoMovieCompilerRecording.create({ registry });
  // Generated rigs already own this table. Only register the fallback when
  // a timed relation reads a point on a rig made without published names.
  type LegacyPoints = evaluateEnvironmentAxisChanges.IProps["legacyPoints"];
  const installLegacyPoints = () => {
    const name = "stagingCompilation.legacyPoints";
    const allocate = records.record<
      Pick<Parameters<LegacyPoints>[0], "links" | "published">, ReturnType<LegacyPoints>, never, never
    >({
      name: "stagingCompilation.legacyPointAllocation",
      frozen: true,
      settled: true,
      compute: (_context, { links, published }) => {
        const ids = AutoMovieKinematicsRigMaking.siteNames(links, published);
        const names: Record<string, string> = Object.create(null);
        for (const [raw, id] of ids) names[id] = raw;
        return { success: true, value: names };
      },
    });
    // Share the allocation by content. Only the occurrence that requested it
    // owns its undo history, even when another entry uses the same table.
    interface IUse {
      readonly owner: string;
      readonly input: Parameters<LegacyPoints>[0];
    }
    const read = records.record<IUse, ReturnType<LegacyPoints>, never, never>({
      name,
      frozen: true,
      settled: true,
      compute: (context, { input: { links, published, points } }) => {
        // All literals reserve names, even when the rig exposes only some as points.
        const allocated = allocate(context, { links, published }).value;
        const names: Record<string, string> = Object.create(null);
        for (const id of points) if (Object.hasOwn(allocated, id)) names[id] = allocated[id]!;
        return { success: true, value: names };
      },
    });
    const query = database.store.queries.get(name);
    if (query) query.historyOwner = (input) => (input as IUse).owner;
    return read;
  };
  let legacyPoints: ReturnType<typeof installLegacyPoints> | undefined;
  const passes = registerPasses(records, () => database.store.activeTrial);
  const { rig: readRig, placements } = installRigReading({
    records,
    admit: (context, rig) => passes(context).admitRig(rig.id, { rig }),
    readers: bindings.readers,
    drawn: bindings.drawn,
  });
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
  const { normalized: { compile, motion, report }, loads, prepareLoads } = registerStaging(
    {
      records,
      rig: (context, key, options) =>
        readRig(context, key, bindings.requiresDrawn.has(key.target) ? { drawn: true } : options),
      inspect: (context, played) =>
        tellWorn(
          played.bodies,
          { motion: played.motion, timed: played.timed },
          isWornBy(context, bindings.relations),
        ),
    },
    (context, pairs) => {
      const services: ReturnType<typeof passes> = passes(context, pairs);
      const admitRig: typeof services.admitRig = services.admitRig;
      // These detached inline rigs cannot gain couplings during admission.
      // Only the installed reader ignores the keep list in that case.
      return {
        ...services,
        canOmitRigNames: (admit, staging) => admit === admitRig &&
          staging.bodies.every(({ rig }) => rig.type === "rig" &&
            (rig.couplings === undefined || (Array.isArray(rig.couplings) && rig.couplings.length === 0))),
      };
    },
    (context, staging, scope, replacements) => {
      const standing = replacements === undefined ? staging : resolveStagedReplacements(
        context, staging, scope, placements, replacements,
      );
      const controls = resolveStagedControls(context, standing, () => openPartModelQueries(registry));
      if (!controls.success && controls.value === null) return controls;
      const afterControls = controls.value ?? standing;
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
    (context, staging, motionValue, continuesState, timed, replacements, scope) => {
      const env = activeRequest?.environment;
      if (!env) return undefined;
      // Axis changes and control limits use the same detached declaration
      // within this query. A missing declaration is also a recorded read.
      const declarations = new Map<string, IAutoMovieEnvironmentDeclaration | undefined>();
      const readEnvironment = (id: string, scope: readonly IAutoMovieCompilerOwner[] = []) => {
        const key = scopedDeclarationKey(id, scope);
        if (declarations.has(key)) return declarations.get(key);
        const declaration = readEnvironmentDecl(context, id, scope);
        declarations.set(key, declaration);
        return declaration;
      };
      const outcome = evaluateEnvironmentAxisChanges({
        staging,
        timed,
        motion: motionValue,
        continues: continuesState,
        readEnvironment,
        compileEnvironment: (decl) => env.compile(decl),
        anchors: (layout) => env.anchors(layout).value,
        legacyPoints: (input, body, environment, owners) => (legacyPoints ??= installLegacyPoints())(context, {
          owner: JSON.stringify([
            database.seen(context).view, scopedDeclarationKey(staging.id, scope ?? []),
            body, scopedDeclarationKey(environment, owners ?? []),
          ]),
          input,
        }).value,
        collisionWorld: (layout) => env.collisionWorld(layout).value,
      }, context.work?.());
      const updatedMotion: IAutoMovieStagedMotion =
        outcome.states !== undefined
          ? {
              ...motionValue,
              environmentStates: outcome.states,
              digest: motionValue.digest && context.digest([
                motionValue.digest, outcome.states,
              ]),
            }
          : motionValue;
      const limits = checkStagedEnvironmentLimits(
        context, staging, updatedMotion, () => openPartModelQueries(registry),
        readEnvironment, replacements,
      );
      return {
        motion: updatedMotion,
        findings: [...outcome.findings, ...limits],
        layoutOf: outcome.layoutOf,
        timedLayouts: outcome.states !== undefined,
        baseLayoutOf: outcome.baseLayoutOf,
      };
    },
    (context, staging) => {
      return resolveStagingRidingSupports({
        staging,
        readEnvironment: (envId, envScope) => {
          const { store } = database;
          // Keep the complete read sequence when it can be charged, observed or replayed.
          if (
            store.activeTrial || store.observe || store.traces.length || store.archive || store.shared ||
            !activeRequest || !("withPlan" in activeRequest.run) || (activeRequest.run as IBinding).pinned
          )
            return readEnvironmentDecl(context, envId, envScope);
          const node = context.member("environment", envId, envScope);
          if (!node?.field("entries")?.value) return undefined;
          const space = node.field("space")?.value;
          return space ? detachEnvironmentData({ space }) : undefined;
        },
        resolveSpace: (space) =>
          openPartModelQueries(registry).space(context, {
            space,
            replaced: [],
          }).value,
      });
    },
    (item) => {
      (database.store.trustedPlain ??= new WeakSet()).add(item);
    },
    (item) => {
      database.store.immutable.add(item);
    },
  );
  const motionName = "stagingCompilation.motionResult";
  const recorded = recordCompilation(records, { compile });
  const askLocated = recordLocated(records, {
    name: "stagingCompilation.located", database, ask: recorded, locate: locateCompilation,
  });
  const askLocatedReport = recordLocated(records, {
    name: "stagingCompilation.reportResult",
    database,
    ask: (context, input) =>
      hasOnlyMotion(database.store, database.seen(context).view, motionName, input)
        ? report(context, input)
        : projectStagingReport(recorded, context, input),
    locate: locateReport,
  });
  const askMotion = records.record<
    ICompilationInput,
    IAutoMovieStagedMotion,
    AutoMovieStagingFindingKind,
    IAutoMovieStagedMotion | null
  >({
    name: motionName,
    frozen: true,
    settled: true,
    identity: ({ id, scope }) => scopedDeclarationKey(id, scope),
    compute: motion,
  });
  const solve = recordSkins(
    records,
    askMotion,
    (target) => hasModelProduct(target, "fit"),
    () => openPartModelQueries(registry),
  );
  const join = recordJoin(records);
  // Motion and load readers project one play. A checked report can instead
  // pass its motion directly to compile or leave a later lookup on a hit.
  // Never give the latter branch the single-reader plan.
  const PLAY_PLAN = createUsePlan({
    entries: [
      { query: "stagingCompilation.join", uses: 1 },
      { query: "stagingCompilation.playedContent", uses: 1 },
      { query: "stagingCompilation.played", uses: 1 },
    ],
  });
  const REPORT_PLAN = createUsePlan({
    entries: [
      { query: "stagingCompilation.join", uses: 1 },
      { query: "stagingCompilation.played", uses: 2 },
      { query: "stagingCompilation.playedContent", uses: 2 },
      { query: "stagingCompilation.checkedReport", uses: 1 },
      { query: "stagingCompilation.checkedReportContent", uses: 1 },
      { query: "stagingCompilation.compilation", uses: 1 },
    ],
  });
  function planned(
    bound: IAutoMovieCompilerRequest,
    plan: ReturnType<typeof createUsePlan>,
  ): IAutoMovieCompilerRequest["run"] {
    const run = bound.run;
    // Archive capture and a pinned or shared reader can keep consuming a
    // result after this projection. Nested requests inherit the outer plan.
    if (!plan || !("withPlan" in run) || database.store.archive || database.store.shared ||
        (run as IBinding).pinned) return run;
    return (run as IBinding).withPlan(plan);
  }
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
      purpose: "compile" | "play" | "loads" = "play",
    ): {
      readonly input: ICompilationInput;
      readonly told: ReturnType<typeof join>["findings"];
    } => {
      const { id, scope = [] } = select(staging);
      const { state, findings } = join(context, continues);
      // A part scene binds its carriers outside the staging declaration. Capture them
      // before the first record lookup, including for a later replay of this input.
      const sceneBindings = typeof staging === "object" && "type" in staging
        ? readPartSceneRidingSupports?.(staging)
        : undefined;
      const raw: ICompilationInput = {
        id,
        scope,
        continues: state,
        ...sceneBindings,
        ...(demand && { demand }),
      };
      // Load readers normalize their own requests just before the load record.
      if (purpose === "loads" || !demand) return { input: raw, told: findings };
      const base = demand.tolerance === undefined ? undefined
        : context.member("staging", id, scope)?.field("tolerance")?.value;
      return { input: withReport(raw, base, purpose), told: findings };
    };
    // Rebind the staging request while evaluating nested environment products.
    return {
      compile(props) {
        const bound = lay(props);
        const run = planned(bound, REPORT_PLAN);
        const answer = withActiveStagingRequest(bound, () =>
          run({ selection: select(props.staging) }, (
            context,
          ) => {
            const { input, told } = open(context, props, "compile");
            return tellBeside(askLocated(context, input), told);
          }),
        );
        if (!answer.value || !props.continues) return answer;
        return { ...answer, value: continuedCompilation(answer.value, props.continues) };
      },
      motion(props) {
        const bound = lay(props);
        const run = planned(bound, PLAY_PLAN);
        const answer = withActiveStagingRequest(bound, () =>
          run({ selection: select(props.staging) }, (
            context,
          ) => {
            const { input, told } = open(context, props);
            return tellBeside(askMotion(context, input), told);
          }),
        );
        if (!answer.value || !props.continues) return answer;
        return { ...answer, value: continuedMotion(answer.value, props.continues) };
      },
      report(props) {
        const bound = lay(props);
        const run = planned(bound, REPORT_PLAN);
        return withActiveStagingRequest(bound, () =>
          run({ selection: select(props.staging) }, (
            context,
          ) => {
            const { input, told } = open(context, props);
            return tellBeside(askLocatedReport(context, input), told);
          }),
        );
      },
      prepareLoads(props) {
        const bound = lay(props);
        const run = planned(bound, PLAY_PLAN);
        return withActiveStagingRequest(bound, () =>
          run({ selection: select(props.staging) }, (
            context,
          ) => {
            const { input, told } = open(context, props, "loads");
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
          open: (context) => open(context, props, "compile"),
          compile: (context, input) => withActiveStagingRequest(bound, () => recorded(context, input)),
          storage,
        });
        if (!answer.value || !props.continues) return answer;
        const compilation = continuedCompilation(answer.value.compilation, props.continues);
        return { ...answer, value: { ...answer.value, compilation } };
      },
      loads(props) {
        const bound = lay(props);
        const run = planned(bound, PLAY_PLAN);
        const { second, side } = props;
        return withActiveStagingRequest(bound, () =>
          run({ selection: select(props.staging) }, (
            context,
          ) => {
            const { input, told } = open(context, props, "loads");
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
                solve(context, { staging, body, model: nameModel(model), interval }),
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
function detachEnvironmentData(
  input: IAutoMovieCompilerQueryContext.IData<Pick<IAutoMovieEnvironmentDeclaration, "space">>,
): Pick<IAutoMovieEnvironmentDeclaration, "space">;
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
