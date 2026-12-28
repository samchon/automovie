import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
} from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../model";
import type { IHumanHeadLayout } from "./IHumanHeadLayout";
import type { IHumanHeadLayoutKey } from "./IHumanHeadLayoutKey";
import { layHumanHeadLayout } from "./layHumanHeadLayout";

/**
 * Register the shared opaque `human.headLayout` query so `human.jaw` (for `human.rig`)
 * and `human.skinSurface` (for `human.skin`) compute `layHumanTrunk` and `layHumanHead`
 * once per person per session.
 */
export function installHumanHeadLayout(
  registry: IAutoMovieCompilerRegistry,
  factories?: IAutoMovieHumanPartFactories,
): (current: IAutoMovieCompilerQueryContext) => IHumanHeadLayout.Read {
  const layout = registry.register<
    IHumanHeadLayoutKey,
    IHumanHeadLayout,
    IAutoMovieModelReader.Finding
  >({
    name: "human.headLayout",
    opaque: true,
    shareable: factories === undefined,
    execute: (_current, { input }) => ({
      success: true,
      value: layHumanHeadLayout(input, factories),
    }),
  });
  return (current) => (input) => {
    const result = layout(current, { input });
    if (!result.success)
      throw new RangeError(result.errors.map(({ reason }) => reason).join("; "));
    return result.value;
  };
}
