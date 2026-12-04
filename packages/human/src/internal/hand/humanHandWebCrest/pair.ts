import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { IAutoMovieHumanHandWebCrest } from "@automovie/interface";

import { PALMAR_SHARE } from "./PALMAR_SHARE";

export function pair(
  input: IAutoMovieHumanHandWebCrest.IInput,
): IAutoMovieHumanHandWebCrest.IPair {
  const at: number = AutoMovieEngineSolidVector.dot(
    AutoMovieEngineSolidVector.sub(input.dorsal, input.mcp),
    input.along,
  );
  const move: number = PALMAR_SHARE * input.phalanx - at;

  return {
    dorsal: input.dorsal,
    palmar: AutoMovieEngineSolidVector.add(
      input.dorsal,
      AutoMovieEngineSolidVector.scale(input.along, move),
    ),
  };
}
