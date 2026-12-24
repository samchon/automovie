import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerFinding,
} from "@automovie/interface";

import { filmFinding } from "./filmFinding";

export function refuse(
  producer: string,
  kind: AutoMovieFilmFindingKind,
  segments: readonly (number | string)[],
  value: unknown,
  expected: string,
  reason: string,
  fix: string,
): { success: false; value: null; errors: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[] } {
  return {
    success: false,
    value: null,
    errors: [
      filmFinding(producer, kind, segments, value, expected, reason, fix),
    ],
  };
}
