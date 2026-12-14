import { AutoMovieCoreSolidVector } from "@automovie/core";
import type { IAutoMovieHumanHandWebCrest } from "@automovie/interface";

import { HUMAN_HAND_WEB_CREST_PALMAR_SHARE } from "./HUMAN_HAND_WEB_CREST_PALMAR_SHARE";

/**
 * The web's two crests.
 *
 * @param input The web's inputs.
 */
export function humanHandWebCrestPair(
  input: IAutoMovieHumanHandWebCrest.IInput,
): IAutoMovieHumanHandWebCrest.IPair {
  const at: number = AutoMovieCoreSolidVector.dot(
    AutoMovieCoreSolidVector.sub(input.dorsal, input.mcp),
    input.along,
  );
  const move: number = HUMAN_HAND_WEB_CREST_PALMAR_SHARE * input.phalanx - at;

  return {
    dorsal: input.dorsal,
    palmar: AutoMovieCoreSolidVector.add(
      input.dorsal,
      AutoMovieCoreSolidVector.scale(input.along, move),
    ),
  };
}
