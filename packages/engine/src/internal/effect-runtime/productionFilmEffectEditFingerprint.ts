import type { IAutoMovieFilmTimeline } from "@automovie/interface";

import { AutoMovieEngineRenderTarget } from "../../render/AutoMovieEngineRenderTarget";
import { AutoMovieEngineCanonicalJson } from "../../text/AutoMovieEngineCanonicalJson";

export function productionFilmEffectEditFingerprint(
  timeline: IAutoMovieFilmTimeline,
): string {
  return AutoMovieEngineRenderTarget.autoMovieRenderDigest(
    AutoMovieEngineCanonicalJson.canonicalize({
      protocol: "automovie.production-render-edit.v2",
      id: timeline.id,
      fps: timeline.fps,
      frameRate: timeline.frameRate,
      totalFrames: timeline.totalFrames,
      segments: timeline.segments,
      omissions: timeline.omissions,
      tracks: timeline.tracks,
    }),
  );
}
