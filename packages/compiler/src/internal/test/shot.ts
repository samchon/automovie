import type { IAutoMovieCompilerLocation, IAutoMovieSequenceEntry, IAutoMovieShot } from "@automovie/interface";
import assert from "node:assert/strict";

import { stillFilm } from "./stillFilm";

/** The shot of the still ball under a name of its own. */
export function shot(id: string, name: string | null = null, location?: IAutoMovieCompilerLocation): IAutoMovieShot {
  const [entry]: readonly IAutoMovieSequenceEntry[] = stillFilm(100, 0).entries;
  assert.ok(entry?.type === "play" && entry.shot.type === "shot");
  return { ...entry.shot, id, name, ...(location && { location }) };
}
