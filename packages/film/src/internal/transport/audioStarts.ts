import type { AutoMovieFilmFindingKind, IAutoMovieCompilerFinding, IAutoMovieCompilerFilm, IAutoMovieResult } from "@automovie/interface";

import { filmFinding } from "../diagnostics/filmFinding";
import { refuse } from "../diagnostics/refuse";
import { playback } from "./playback";

export function audioStarts(
  clock: IAutoMovieCompilerFilm.ITransport,
  cues: readonly IAutoMovieCompilerFilm.ICue[],
  assets: readonly IAutoMovieCompilerFilm.IAsset[],
): ReturnType<IAutoMovieCompilerFilm["audioStarts"]> {
  const valid: ReturnType<typeof playback> = playback(clock, 0);
  if (!valid.success) return valid;
  const decoded: Map<string, IAutoMovieCompilerFilm.IAsset | null> = new Map();
  for (const asset of assets) decoded.set(asset.asset, decoded.has(asset.asset) ? null : asset);
  return { success: true, value: cues.map((cue: IAutoMovieCompilerFilm.ICue, index: number):
    IAutoMovieResult<IAutoMovieCompilerFilm.IStart | null, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null> => {
    const source: IAutoMovieCompilerFilm.IAsset | null | undefined = decoded.get(cue.asset);
    if (!source || source.digest !== cue.digest || source.duration <= 0)
      return { success: false, value: null, errors: [{
        ...filmFinding("film.audio", "audio", ["cues", index, "asset"], cue.asset,
          "One decoded asset with matching digest", "Missing, ambiguous or changed audio.", "Decode the referenced revision."),
        location: { subject: cue.id, ...(cue.clock === "film" ? { filmTime: cue.start } : {}) },
      }] };
    const playbackRate: number = cue.rate * clock.rate;
    // Detect overflow of the cue-by-transport playback rate product.
    if (
      cue.clock !== clock.clock ||
      cue.offset < 0 ||
      cue.offset > source.duration ||
      (cue.duration !== null && cue.duration < 0) ||
      playbackRate <= 0 ||
      playbackRate === Infinity ||
      cue.gain < 0 ||
      cue.pan < -1 ||
      cue.pan > 1
    )
      return refuse("film.audio", "audio", ["cues", index], cue.id, "A playable cue on this transport",
        "The cue has invalid timing or mix parameters.", "Check clock, offset, duration, gain, pan and rate.");
    const at: number = Math.max(clock.second, cue.start);
    const offset: number = cue.offset + (at - cue.start) * cue.rate;
    const end: number = Math.min(clock.interval[1], cue.duration === null ? Infinity : cue.start + cue.duration);
    const duration: number = Math.min(source.duration - offset, (end - at) * cue.rate);
    if (!clock.playing || duration <= 0) return { success: true, value: null };
    const delay: number = (at - clock.second) / clock.rate;
    // Detect overflow of the wall-clock delay division.
    if (Math.abs(delay) === Infinity)
      return refuse("film.audio", "audio", ["cues", index], cue.id, "Finite wall delay",
        "The cue cannot be scheduled at this rate.", "Use a shorter transport interval.");
    const { id, asset, digest, gain, pan } = cue;
    return { success: true, value: { id, asset, digest, gain, pan, offset, duration, delay, playbackRate } };
  }) };
}
