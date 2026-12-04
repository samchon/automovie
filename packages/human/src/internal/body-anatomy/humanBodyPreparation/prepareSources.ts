import type { IAutoMovieHumanBodySources, IAutoMovieHumanTrunkBuild } from "@automovie/interface";
import { AutoMovieHumanBodySources } from "../../../generation/AutoMovieHumanBodySources";

import { trunkSource } from "./trunkSource";

export function prepareSources(
  input: IAutoMovieHumanBodySources.IInput,
): IAutoMovieHumanBodySources.IOriginal {
  let completingLeg: boolean = false;
  const original: IAutoMovieHumanBodySources.IOriginal =
    AutoMovieHumanBodySources.create({
      ...input,
      completeLeg: (): void => {
        if (completingLeg)
          throw new Error(
            "The actual trunk parent preparation was reentered before publication",
          );
        completingLeg = true;
        try {
          completeLeg(original);
        } finally {
          completingLeg = false;
        }
      },
    });
  return original;
}

/*
 * A completed trial is not a final parent when the actual trunk source failed publication.
 */
function completeLeg(context: IAutoMovieHumanBodySources.IOriginal): void {
  const actual: IAutoMovieHumanTrunkBuild.IOutput = trunkSource(context);
  if (actual.trunk === null)
    throw new Error(
      `The actual coupled trunk parent is unavailable: ${JSON.stringify(actual.diagnostics)}`,
    );
}
