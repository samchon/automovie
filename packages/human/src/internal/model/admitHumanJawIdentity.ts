import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanPreparedSkinJaw,
  IAutoMovieModelReader,
} from "@automovie/interface";

import { humanFinding } from "./humanFinding";

/** Reject a jaw measured against a different head before any mesh is constructed. */
export function admitHumanJawIdentity(
  head: Pick<IAutoMovieHumanHeadIdentity, "mouthOpening" | "mandibularLaterotrusion">,
  jaw: IAutoMovieCompilerQueryContext.IData<IAutoMovieHumanPreparedSkinJaw.IRegistration>,
): IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] {
  const errors: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
  for (const key of ["mouthOpening", "mandibularLaterotrusion"] as const)
    if (head[key] !== jaw.head[key])
      errors.push(humanFinding("human.skinPreparation", "reference", ["human", "jaw", "head", key],
        "the same head observation", "Jaw and subject have different limits.", jaw.head[key]));
  if (jaw.opening.separation !== jaw.head.mouthOpening || !jaw.opening.observation.trim())
    errors.push(humanFinding("human.skinPreparation", "reference", ["human", "jaw", "opening"],
      "a named observation at the registered maximum separation", "Missing or mismatched opening endpoint."));
  return errors;
}
