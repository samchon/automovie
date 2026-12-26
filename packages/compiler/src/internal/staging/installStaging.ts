import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieCompilerStaging,
  IAutoMovieStagedLoad,
  IAutoMovieStagedMotion,
  IAutoMovieStagingReport,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { AutoMovieCompilerRigReading } from "../../services/AutoMovieCompilerRigReading";
import { AutoMovieCompilerStagingCompilation } from "../../services/AutoMovieCompilerStagingCompilation";
import type { ICompilationInput } from "../motion-archive/ICompilationInput";
import { findStaging } from "../motion-archive/findStaging";
import { keepCompilation } from "../motion-archive/keepCompilation";
import { locateCompilation } from "../motion-archive/locateCompilation";
import { locateReport } from "../motion-archive/locateReport";
import { readJoin } from "../motion-archive/readJoin";
import { recordCompilation } from "../motion-archive/recordCompilation";
import { tellBeside } from "../motion-archive/tellBeside";
import type { IRigReader } from "../rig-reading/IRigReader";
import { DRAWN_READERS } from "../rig-reading/DRAWN_READERS";
import { RIG_READERS } from "../rig-reading/RIG_READERS";
import { isWornBy } from "../rig-reading/isWornBy";
import { readFigureRig } from "../rig-reading/readFigureRig";
import { DECLARATION_KINDS } from "../session/DECLARATION_KINDS";
import type { IServiceHost } from "../session/IServiceHost";
import { tellWorn } from "../staging-compilation/tellWorn";
import type { ISkinInput } from "../staging-skins/ISkinInput";
import { recordSkins } from "../staging-skins/recordSkins";

/**
 * Register the compilation of stagings and bind it to the requests of a session. The
 * whole compile is one computation, so its answer can come from an earlier process.
 * Motion-only reads (`motion`, `loads`, `prepareLoads`, `skins`) skip staging report
 * generation and share one cached played motion with lazy `report` and `compile`.
 */
export function installStaging(
  registry: IAutoMovieCompilerRegistry,
  { database, identity }: IServiceHost,
): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerStaging {
  const records = AutoMovieCompilerRecording.create({ registry });
  const { compile, motion, report, loads, prepareLoads } =
    AutoMovieCompilerStagingCompilation.open({
      records,
      rig: AutoMovieCompilerRigReading.install({
        records,
        readers: RIG_READERS,
        resolveReader: (target) =>
          DECLARATION_KINDS.has(target) ? undefined : (readFigureRig as IRigReader),
        drawn: DRAWN_READERS,
      }),
      inspect: (context, played) =>
        tellWorn(
          played.bodies,
          {
            compilation: { motion: played.motion, report: undefined as never },
            timed: played.timed,
          },
          (dressing, body) => isWornBy(context, dressing, body),
        ),
    });
  const ask = recordCompilation(records, compile);
  const askMotion = records.record<
    ICompilationInput,
    IAutoMovieStagedMotion,
    AutoMovieStagingFindingKind,
    IAutoMovieStagedMotion | null
  >({
    name: "stagingCompilation.motionResult",
    frozen: true,
    identity: ({ id, scope }) =>
      JSON.stringify([...scope.map((owner) => [owner.type, owner.id]), id]),
    compute(context, { id, scope, continues, demand }) {
      const found: ReturnType<typeof findStaging> = findStaging(
        context,
        { id, scope },
        "staging.motion",
        false,
      );
      return found.success
        ? motion(context, {
            staging: found.value,
            ...(continues && { continues }),
            ...(demand && { demand }),
          })
        : found;
    },
  });
  const askReport = records.record<
    ICompilationInput,
    IAutoMovieStagingReport,
    AutoMovieStagingFindingKind,
    IAutoMovieStagingReport | null
  >({
    name: "stagingCompilation.reportResult",
    frozen: true,
    identity: ({ id, scope }) =>
      JSON.stringify([...scope.map((owner) => [owner.type, owner.id]), id]),
    compute(context, { id, scope, continues, demand }) {
      const found: ReturnType<typeof findStaging> = findStaging(
        context,
        { id, scope },
        "staging.report",
      );
      return found.success
        ? report(context, {
            staging: found.value,
            ...(continues && { continues }),
            ...(demand && { demand }),
          })
        : found;
    },
  });
  const solve = recordSkins(records, askMotion);
  return (request) => {
    const open = ({
      staging,
      continues,
      demand,
    }: IAutoMovieCompilerStaging.IRequest): {
      readonly request: IAutoMovieCompilerRequest;
      readonly input: ICompilationInput;
      readonly told: ReturnType<typeof readJoin>["findings"];
    } => {
      const local = typeof staging === "object" && "type" in staging
        ? staging
        : undefined;
      const { id, scope = [] } = select(staging);
      const { state, findings } = readJoin(continues);
      return {
        request: local ? request.with(local) : request,
        input: {
          id,
          scope,
          continues: state,
          ...(demand && { demand }),
        },
        told: findings,
      };
    };
    return {
      compile(props) {
        const { request: laid, input, told } = open(props);
        return laid.run({ selection: select(props.staging) }, (context) =>
          tellBeside(
            locateCompilation(
              database.seen(context),
              input,
              ask(context, input),
            ),
            told,
          ),
        );
      },
      motion(props) {
        const { request: laid, input, told } = open(props);
        return laid.run({ selection: select(props.staging) }, (context) =>
          tellBeside(askMotion(context, input), told),
        );
      },
      report(props) {
        const { request: laid, input, told } = open(props);
        return laid.run({ selection: select(props.staging) }, (context) =>
          tellBeside(
            locateReport(
              database.seen(context),
              input,
              askReport(context, input),
            ),
            told,
          ),
        );
      },
      prepareLoads(props) {
        const { request: laid, input, told } = open(props);
        const { continues, demand } = input;
        return laid.run({ selection: select(props.staging) }, (context) => {
          const found: ReturnType<typeof findStaging> = findStaging(
            context,
            input,
            "staging.prepareLoads",
            false,
          );
          const prepared = found.success
            ? prepareLoads(context, {
                staging: found.value,
                ...(continues && { continues }),
                ...(demand && { demand }),
              })
            : found;
          return tellBeside(prepared, told);
        });
      },
      keep: (props, storage) =>
        keepCompilation({
          database,
          identity,
          ...open(props),
          compile: ask,
          storage,
        }),
      loads(props) {
        const { request: laid, input, told } = open(props);
        const { second, side } = props;
        const { continues, demand } = input;
        return laid.run({ selection: select(props.staging) }, (context) => {
          const found: ReturnType<typeof findStaging> = findStaging(
            context,
            input,
            "staging.loads",
            false,
          );
          const borne: IAutoMovieStagingResult<
            readonly (IAutoMovieStagedLoad | null)[],
            readonly (IAutoMovieStagedLoad | null)[] | null
          > = found.success
            ? loads(context, {
                staging: found.value,
                ...(continues && { continues }),
                ...(demand && { demand }),
                second,
                side,
              })
            : found;
          return tellBeside(borne, told);
        });
      },
      skins(props) {
        const { request: laid, input: staging, told } = open(props);
        const { body, model, interval } = props;
        const local = typeof model === "object" && "type" in model
          ? model
          : undefined;
        return (local ? laid.with(local) : laid).run(
          { selection: select(props.staging) },
          (context) =>
            tellBeside(
              solve(context, { staging, body, model: nameModel(model), interval }),
              told,
            ),
        );
      },
    };
  };
}

/** Name a model without the places and the content of its declaration. */
function nameModel(
  model: IAutoMovieCompilerStaging.ISkinRequest["model"],
): ISkinInput.IModel {
  if (typeof model === "string") return model;
  if (!("target" in model))
    return { target: model.type, id: model.id } as ISkinInput.IModel;
  const { target, id, scope } = model;
  return { target, id, ...(scope && { scope }) } as ISkinInput.IModel;
}

function select(
  staging: IAutoMovieCompilerStaging.IRequest["staging"],
): IAutoMovieCompilerSelection<"staging"> {
  if (typeof staging === "string") return { target: "staging", id: staging };
  return "target" in staging ? staging : { target: "staging", id: staging.id };
}
