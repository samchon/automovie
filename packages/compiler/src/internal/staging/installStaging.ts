import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieCompilerRequest,
  IAutoMovieCompilerSelection,
  IAutoMovieCompilerStaging,
} from "@automovie/interface";

import { AutoMovieCompilerRecording } from "../../services/AutoMovieCompilerRecording";
import { AutoMovieCompilerRigReading } from "../../services/AutoMovieCompilerRigReading";
import { AutoMovieCompilerStagingCompilation } from "../../services/AutoMovieCompilerStagingCompilation";
import { readStaging } from "./readStaging";

/** Register the compilation of stagings and bind it to the requests of a session. */
export function installStaging(
  registry: IAutoMovieCompilerRegistry,
): (request: IAutoMovieCompilerRequest) => IAutoMovieCompilerStaging {
  const records = AutoMovieCompilerRecording.create({ registry });
  const compile = AutoMovieCompilerStagingCompilation.install({
    records,
    rig: AutoMovieCompilerRigReading.install({ records }),
  });
  return (request) => ({
    compile({ staging, continues }) {
      const local = typeof staging === "object" && "type" in staging ? staging : undefined;
      const selection = select(staging);
      return (local ? request.with(local) : request).run({ selection }, (context) => {
        const member = context.member("staging", selection.id, selection.scope);
        if (member) return compile(context, { staging: readStaging(member), ...(continues ? { continues } : {}) });
        return {
          success: false, value: null, errors: [{
            domain: "compiler", producer: "staging.compile", kind: "reference", severity: "error",
            segments: [], path: "", sources: [], iterations: [], value: selection.id,
            expected: "One declared staging", reason: "The selected staging is absent in this scope.",
            fix: "Choose a declared id in the selected scope or supply the missing declaration.",
            feasible: {
              kind: "alternatives",
              values: context.index("staging", selection.scope).map((one): string => one.id),
            },
          }],
        };
      });
    },
    async keep(props) {
      // @todo Read the address of this staging and of the session's identity, compare
      // what the stored compilation had read, and otherwise compile and store. A
      // command in a process of its own needs it, so that it compiles nothing twice.
      return request.run({ selection: select(props.staging) }, () =>
        AutoMovieGeometryRefusalOperations.unwritten("AutoMovieCompilerStaging.keep", props));
    },
  });
}

function select(staging: IAutoMovieCompilerStaging.IRequest["staging"]): IAutoMovieCompilerSelection<"staging"> {
  if (typeof staging === "string") return { target: "staging", id: staging };
  return "target" in staging ? staging : { target: "staging", id: staging.id };
}
