import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieCompilerStaging,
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
import type { IServiceHost } from "../session/IServiceHost";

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
  });
  const ask = recordCompilation(records, compile);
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
        const { request: laid, input } = open(props);
        const { second, side } = props;
        const { continues } = input;
        return laid.run({ selection: select(props.staging) }, (context) => {
          const found: ReturnType<typeof findStaging> = findStaging(
            context,
            input,
            "staging.loads",
          );
          return found.success
            ? loads(context, {
                staging: found.value,
                ...(continues && { continues }),
                second,
                side,
              })
            : found;
        });
      },
    };
  };
}

function select(
  staging: IAutoMovieCompilerStaging.IRequest["staging"],
): IAutoMovieCompilerSelection<"staging"> {
  if (typeof staging === "string") return { target: "staging", id: staging };
  return "target" in staging ? staging : { target: "staging", id: staging.id };
}
