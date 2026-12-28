import type { IAutoMovieGeometryPartCompiled } from "@automovie/geometry";
import type { IAutoMovieCompilerQueryContext, IAutoMovieStaging } from "@automovie/interface";

import { scopedDeclarationKey } from "../../records/scopedDeclarationKey";
import type { IPartModelQueries } from "./IPartModelQueries";

/** Read the controls only when a command or sample names one. Rig reading owns model failures. */
export function stagedControlModels(
  context: IAutoMovieCompilerQueryContext,
  staging: IAutoMovieStaging,
  open: () => IPartModelQueries,
): Pick<ReadonlyMap<string, IAutoMovieGeometryPartCompiled>, "get"> | undefined {
  if (!staging.bodies.some(({ rig }) => rig.type === "reference" && rig.target === "part-model"))
    return undefined;
  type Model = IAutoMovieGeometryPartCompiled | null;
  let readers: Map<string, () => Model> | undefined;
  return {
    get(id) {
      readers ??= index();
      return readers.get(id)?.() ?? undefined;
    },
  };

  function index(): Map<string, () => Model> {
    const byBody = new Map<string, () => Model>();
    const known = new Map<string, Model>();
    for (const { id, rig } of staging.bodies) {
      if (rig.type !== "reference" || rig.target !== "part-model") continue;
      let answer: Model | undefined;
      byBody.set(id, () => {
        if (answer !== undefined) return answer;
        const { scope } = rig;
        const key = scopedDeclarationKey(rig.id, scope ?? []);
        answer = known.get(key);
        if (answer === undefined) {
          const compiled = open().compile(context, {
            id: rig.id,
            ...(scope === undefined ? {} : { scope }),
          }, "omit");
          // Retain partial compiled control maps so surviving controls still resolve
          // while rig-reading owns the model's compilation errors.
          answer = compiled.value;
          known.set(key, answer);
        }
        return answer;
      });
    }
    return byBody;
  }
}
