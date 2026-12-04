import type { IAutoMovieHumanBodyIdentity, IAutoMovieHumanF1, IAutoMovieViewPart } from "@automovie/interface";
import { AutoMovieHumanF1NativeLaw } from "../../../generation/AutoMovieHumanF1NativeLaw";

import { assemble } from "./assemble";
import { nativeFrom } from "./nativeFrom";
import { constructionFrom } from "./constructionFrom";

export function assembleBody(
  inputs: Required<
    Pick<IAutoMovieHumanBodyIdentity, "hipJointCentreBreadth">
  >,
): IAutoMovieHumanF1.IAssembly {
  const original: IAutoMovieHumanF1.IAssembly = assemble();
  const originals: ReadonlyMap<string, IAutoMovieViewPart> =
    constructionFrom(original).sources;
  const prepared = AutoMovieHumanF1NativeLaw.prepare(original, originals);
  return nativeFrom(
    {
      ...prepared.fields,
      hipJointCentreBreadth: inputs.hipJointCentreBreadth,
    },
    prepared,
  );
}
