import type { IAutoMoviePhysicalPlaybackError } from "@automovie/interface";

export function playbackError(
  kind: IAutoMoviePhysicalPlaybackError["kind"],
  reason: string,
  value: unknown,
): IAutoMoviePhysicalPlaybackError {
  return {
    domain: "physical-playback",
    kind,
    severity: "error",
    path: "",
    value,
    expected: "a complete compatible archive within the publication limits",
    reason,
    fix: "Check the manifest, archive contents and allocation limits.",
  };
}
