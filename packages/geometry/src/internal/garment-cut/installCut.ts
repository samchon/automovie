import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSection,
} from "@automovie/interface";

import { CUT_QUERY } from "./CUT_QUERY";
import type { cutGarment } from "./cutGarment";

export function installCut(registry: IAutoMovieCompilerRegistry): (
  context: IAutoMovieCompilerQueryContext,
  garment: IAutoMovieCompilerQueryContext.IData<IAutoMovieGarmentDeclaration>,
  sections: Readonly<Record<string, IAutoMovieGarmentSection>>,
) => ReturnType<typeof cutGarment> {
  const call = registry.register(CUT_QUERY);
  return (
    context: IAutoMovieCompilerQueryContext,
    { type: _type, id: _id, ...garment }: IAutoMovieCompilerQueryContext.IData<IAutoMovieGarmentDeclaration>,
    sections: Readonly<Record<string, IAutoMovieGarmentSection>>,
  ): ReturnType<typeof cutGarment> => call(context, {
    type: "content",
    input: { garment, sections },
  });
}
