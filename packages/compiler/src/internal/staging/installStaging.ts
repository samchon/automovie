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
import { keepCompilation } from "../motion-archive/keepCompilation";
import { locateCompilation } from "../motion-archive/locateCompilation";
import { readJoin } from "../motion-archive/readJoin";
import { recordCompilation } from "../motion-archive/recordCompilation";
import { tellBeside } from "../motion-archive/tellBeside";
import type { IServices } from "../session/IServices";

/**
 * Register the compilation of stagings and bind it to the requests of a session. The
 * whole compile is one computation, so its answer can come from an earlier process.
 */
export function installStaging(
  registry: IAutoMovieCompilerRegistry,
  { database, identity }: Parameters<IServices["staging"]>[1],
): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerStaging {
  const records = AutoMovieCompilerRecording.create({ registry });
  const ask = recordCompilation(
    records,
    AutoMovieCompilerStagingCompilation.install({
      records,
      rig: AutoMovieCompilerRigReading.install({ records }),
    }),
  );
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
    };
  };
}

function select(
  staging: IAutoMovieCompilerStaging.IRequest["staging"],
): IAutoMovieCompilerSelection<"staging"> {
  if (typeof staging === "string") return { target: "staging", id: staging };
  return "target" in staging ? staging : { target: "staging", id: staging.id };
}
