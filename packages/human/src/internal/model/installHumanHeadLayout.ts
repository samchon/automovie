import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
} from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../model";
import type { IHumanHeadLayout } from "./IHumanHeadLayout";
import type { IHumanHeadLayoutKey } from "./IHumanHeadLayoutKey";
import { layHumanHeadLayout } from "./layHumanHeadLayout";

/** Isolated jaw queries share their layout. Each skin lays out its own head and trunk. */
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
    // The anatomical layout ends at the lips. A selected feature builder,
    // however, receives the whole identity and may look at the teeth.
    if (!input.features?.length && input.head.face.mouth.dentition !== undefined) {
      const { head } = input;
      const mouth = { ...head.face.mouth };
      delete mouth.dentition;
      input = { ...input, head: { ...head, face: { ...head.face, mouth } } };
    }
    const result = layout(current, { input });
    if (!result.success)
      throw new RangeError(result.errors.map(({ reason }) => reason).join("; "));
    return result.value;
  };
}
