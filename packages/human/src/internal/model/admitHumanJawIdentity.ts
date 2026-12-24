import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanHeadIdentity,
  IAutoMovieHumanPreparedSkinJaw,
  IAutoMovieModelReader,
} from "@automovie/interface";

import { humanFinding } from "./humanFinding";

/** Warn of a jaw that was measured against a different head. */
export function admitHumanJawIdentity(
  head: Pick<IAutoMovieHumanHeadIdentity, "mouthOpening" | "mandibularLaterotrusion">,
  jaw: IAutoMovieCompilerQueryContext.IData<IAutoMovieHumanPreparedSkinJaw.IRegistration>,
): IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] {
  const warnings: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
  for (const key of ["mouthOpening", "mandibularLaterotrusion"] as const)
    if (head[key] !== jaw.head[key])
      warnings.push(warning(["human", "jaw", "head", key],
        "the same head observation", "Jaw and subject have different limits. The jaw is drawn by the jaw's law.", jaw.head[key]));
  if (
    jaw.opening.separation !== jaw.head.mouthOpening ||
    !jaw.opening.observation.trim()
  )
    warnings.push(warning(["human", "jaw", "opening"],
      "a named observation at the registered maximum separation", "Missing or mismatched opening endpoint. The jaw is drawn by the jaw's law."));
  return warnings;
}

function warning(
  segments: readonly string[], expected: string, reason: string, value: number | null = null,
): IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding> {
  return {
    ...humanFinding("human.skinPreparation", "reference", segments, expected, reason, value),
    severity: "warning",
  };
}
