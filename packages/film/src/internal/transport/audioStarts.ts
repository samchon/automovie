import type {
  AutoMovieFilmFindingKind,
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
} from "@automovie/interface";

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
  for (const asset of assets)
    decoded.set(asset.asset, decoded.has(asset.asset) ? null : asset);
  return { success: true, value: cues.map((cue: IAutoMovieCompilerFilm.ICue, index: number):
    IAutoMovieResult<IAutoMovieCompilerFilm.IStart | null, IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>, null> => {
    const source: IAutoMovieCompilerFilm.IAsset | null | undefined = decoded.get(cue.asset);
    const validSource: boolean =
      source !== undefined &&
      source !== null &&
      source.digest === cue.digest &&
      source.duration > 0 &&
      source.duration < Infinity;
    if (!validSource)
      return { success: false, value: null, errors: [{
        ...filmFinding("film.audio", "audio", ["cues", index, "asset"], cue.asset,
          "One decoded asset with matching digest", "Missing, ambiguous or changed audio.", "Decode the referenced revision."),
        location: { subject: cue.id, ...(cue.clock === "film" ? { filmTime: cue.start } : {}) },
      }] };
    const assetSource: IAutoMovieCompilerFilm.IAsset = source!;
    const playbackRate: number = cue.rate * clock.rate;
    const validTiming: boolean =
      cue.clock === clock.clock &&
      Math.abs(cue.start) < Infinity &&
      cue.offset >= 0 &&
      cue.offset <= assetSource.duration &&
      (cue.duration === null ||
        (cue.duration >= 0 && cue.duration < Infinity)) &&
      playbackRate > 0 &&
      playbackRate < Infinity;
    if (!validTiming)
      return refuse("film.audio", "audio", ["cues", index], cue.id, "A playable cue on this transport",
        "The cue has invalid timing.", "Check clock, offset, duration and rate.");
    const gain: number = Math.max(0, cue.gain);
    const pan: number = Math.min(1, Math.max(-1, cue.pan));
    const warnings: IAutoMovieCompilerFinding<AutoMovieFilmFindingKind>[] = [];
    if (cue.gain < 0) warnings.push(tell("gain", "A gain of zero or more", "The gain is below zero. The cue is silent.",
      "Use a linear gain of zero or more."));
    if (cue.pan < -1 || cue.pan > 1) warnings.push(tell("pan", "A pan from -1 to 1",
      `The pan lies past its range. It is taken at ${pan}.`, "Keep the pan from -1 to 1."));
    const advice: { readonly warnings?: typeof warnings } = warnings.length ? { warnings } : {};
    const at: number = Math.max(clock.second, cue.start);
    const offset: number = cue.offset + (at - cue.start) * cue.rate;
    const end: number = Math.min(clock.interval[1], cue.duration === null ? Infinity : cue.start + cue.duration);
    const duration: number = Math.min(assetSource.duration - offset, (end - at) * cue.rate);
    if (!clock.playing || duration <= 0) return { success: true, value: null, ...advice };
    const delay: number = (at - clock.second) / clock.rate;
    // Detect overflow of the wall-clock delay division.
    if (Math.abs(delay) === Infinity)
      return refuse("film.audio", "audio", ["cues", index], cue.id, "Finite wall delay",
        "The cue cannot be scheduled at this rate.", "Use a shorter transport interval.");
    const { id, asset, digest } = cue;
    return { success: true, value: { id, asset, digest, gain, pan, offset, duration, delay, playbackRate }, ...advice };

    function tell(field: "gain" | "pan", expected: string, reason: string, fix: string): (typeof warnings)[number] {
      return {
        ...filmFinding("film.audio", "audio", ["cues", index, field], cue[field], expected, reason, fix),
        location: { subject: cue.id, ...(cue.clock === "film" ? { filmTime: cue.start } : {}) },
      };
    }
  }) };
}
