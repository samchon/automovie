import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieCompilerStaging,
  IAutoMovieStagedLoad,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { AutoMovieCompilerRigReading } from "../../services/AutoMovieCompilerRigReading";
import { AutoMovieCompilerStagingCompilation } from "../../services/AutoMovieCompilerStagingCompilation";
import type { ICompilationInput } from "../motion-archive/ICompilationInput";
import { findStaging } from "../motion-archive/findStaging";
import { keepCompilation } from "../motion-archive/keepCompilation";
import { locateCompilation } from "../motion-archive/locateCompilation";
import { readJoin } from "../motion-archive/readJoin";
import { recordCompilation } from "../motion-archive/recordCompilation";
import { tellBeside } from "../motion-archive/tellBeside";
import { isWornBy } from "../rig-reading/isWornBy";
import type { IServiceHost } from "../session/IServiceHost";
import type { ISkinInput } from "../staging-skins/ISkinInput";
import { recordSkins } from "../staging-skins/recordSkins";

/**
 * Register the compilation of stagings and bind it to the requests of a session. The
 * whole compile is one computation, so its answer can come from an earlier process.
 */
export function installStaging(
  registry: IAutoMovieCompilerRegistry,
  { database, identity }: IServiceHost,
): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerStaging {
  const records = AutoMovieCompilerRecording.create({ registry });
  const { compile, loads } = AutoMovieCompilerStagingCompilation.open({
    records,
    rig: AutoMovieCompilerRigReading.install({ records }),
    isWornBy,
  });
  const ask = recordCompilation(records, compile);
  const solve = recordSkins(records, ask);
  return (request) => {
    const open = ({ staging, continues }: IAutoMovieCompilerStaging.IRequest): {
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
        input: { id, scope, continues: state },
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
        const { continues } = input;
        return laid.run({ selection: select(props.staging) }, (context) => {
          const found: ReturnType<typeof findStaging> = findStaging(
            context,
            input,
            "staging.loads",
          );
          const borne: IAutoMovieStagingResult<readonly (IAutoMovieStagedLoad | null)[]> = found.success
            ? loads(context, {
                staging: found.value,
                ...(continues && { continues }),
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
