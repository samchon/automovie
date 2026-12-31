import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentSection,
} from "@automovie/interface";

import { CUT_QUERY } from "./CUT_QUERY";
import type { ICutInput } from "./ICutInput";
import type { cutGarment } from "./cutGarment";

export function installCut(registry: IAutoMovieCompilerRegistry): (
  context: IAutoMovieCompilerQueryContext,
  garment: IAutoMovieCompilerQueryContext.IData<IAutoMovieGarmentDeclaration>,
  sections: Readonly<Record<string, IAutoMovieGarmentSection>>,
  wearing?: ICutInput["wearing"],
  joints?: ICutInput["joints"],
) => ReturnType<typeof cutGarment> {
  const call = registry.register(CUT_QUERY);
  return (
    context: IAutoMovieCompilerQueryContext,
    { type: _type, id: _id, ...garment }: IAutoMovieCompilerQueryContext.IData<IAutoMovieGarmentDeclaration>,
    sections: Readonly<Record<string, IAutoMovieGarmentSection>>,
    wearing?: ICutInput["wearing"],
    joints?: ICutInput["joints"],
  ): ReturnType<typeof cutGarment> => call(context, {
    input: { garment, sections, ...(joints && { joints }), ...(wearing && { wearing }) },
  });
}
