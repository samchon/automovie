import type { IAutoMovieHumanF1, IAutoMovieHumanF1NativeLaw } from "@automovie/interface";
import { AutoMovieHumanF1NativeLaw } from "../../../generation/AutoMovieHumanF1NativeLaw";

import { assemble } from "./assemble";
import { nativeFrom } from "./nativeFrom";
import { constructionFrom } from "./constructionFrom";

export function assembleNative(
  fields: IAutoMovieHumanF1NativeLaw.IFields,
): IAutoMovieHumanF1.IAssembly {
  const original: IAutoMovieHumanF1.IAssembly = assemble();
  return nativeFrom(
    fields,
    AutoMovieHumanF1NativeLaw.prepare(
      original,
      constructionFrom(original).sources,
    ),
  );
}
