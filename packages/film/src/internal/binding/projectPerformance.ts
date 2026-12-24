import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerSelection,
  IAutoMovieMotionPerformance,
  IAutoMovieMotionSpawn,
} from "@automovie/interface";

import type { IBinding } from "./IBinding";
import { eachOwner } from "./eachOwner";
import { findScope } from "./findScope";

/** Read the performers and the props of a performance as the subjects of a shot. */
export function projectPerformance(
  context: IAutoMovieCompilerQueryContext,
  selection: IAutoMovieCompilerSelection<"performance">,
  member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieMotionPerformance>,
): Pick<IBinding, "performers" | "props" | "models"> {
  const performers: string[] = [];
  const props: string[] = [];
  const models: IBinding["models"][number][] = [];
  // A placed performer takes its model from the environment. A prop may have none.
  function select(type: "performer" | "prop", id: string,
    use: IAutoMovieCompilerQueryContext.IData<IAutoMovieMotionSpawn["subject"]>): void {
    const target: IBinding.Subject = use.type === "reference"
      ? use.target
      : use.type;
    models.push({
      id,
      selection: findScope(context, target, use, [
        ...eachOwner(selection),
        { type, id },
      ]),
    });
  }
  for (const { id, source } of member.field("performers")!.value) {
    performers.push(id);
    if (source.type === "spawn") select("performer", id, source.subject);
  }
  for (const { id, subject } of member.field("props")?.value ?? []) {
    props.push(id);
    if (subject) select("prop", id, subject);
  }
  return { performers, props, models };
}
