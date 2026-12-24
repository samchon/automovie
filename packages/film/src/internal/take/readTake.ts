import type { IAutoMovieCompilerFilm } from "@automovie/interface";

import { refuse } from "../diagnostics/refuse";
import { validTake } from "./validTake";

export function readTake(
  artifact: Uint8Array,
): ReturnType<IAutoMovieCompilerFilm["readTake"]> {
  let parsed: unknown;
  try {
    parsed =
      JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(artifact));
  } catch {
    return refuse(
      "film.readTake",
      "take",
      ["artifact"],
      artifact.byteLength,
      "UTF-8 JSON",
      "take-schema: malformed JSON",
      "Use the complete saved artifact.",
    );
  }
  if (
    !parsed ||
    typeof parsed !== "object" ||
    !("version" in
    parsed) ||
    parsed.version !== 1
  )
    return refuse("film.readTake", "take", ["version"], null, "Version 1",
      "take-version: expected version 1 at $take.version", "Select a version 1 artifact.");
  if (!validTake(parsed)) return refuse("film.readTake", "take", ["artifact"], artifact.byteLength,
    "A portable take with unique identities", "take-schema: malformed take or provenance",
    "Check the anchor, relative paths, digests, providers and seeds.");
  return { success: true, value: parsed };
}
