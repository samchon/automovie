import type {
  IAutoMovieCompilerContentKey,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieGarmentCut,
  IAutoMovieModelReader,
} from "@automovie/interface";

import type { ICutInput } from "./ICutInput";
import { cutGarment } from "./cutGarment";

/** Standalone cuts and dressing requests share the same registered definition. */
export const CUT_QUERY: IAutoMovieCompilerRegistry.IDefinition<
  ICutInput, IAutoMovieGarmentCut, IAutoMovieModelReader.Finding, "content"
> = {
  name: "garment.cut",
  keying: "content",
  execute(
    context: IAutoMovieCompilerQueryContext,
    key: IAutoMovieCompilerContentKey<ICutInput>,
  ): ReturnType<typeof cutGarment> {
    return context.service("garment.draft", cutGarment, key.input);
  },
};
