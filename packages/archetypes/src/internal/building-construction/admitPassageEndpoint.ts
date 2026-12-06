import type { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import type { PassageEndpoint } from "./PassageEndpoint";

/**
 * Normalize a tagged plain anchor to the saved bare path, the single form the
 * landing resolver reads for that mode.
 */
export function admitPassageEndpoint(
  input: AutoMovieArchetypeEnvironment.IPassageEndpoint,
): PassageEndpoint {
  if (typeof input === "string") return input;
  return input.type === "anchor" ? input.anchor : input;
}
