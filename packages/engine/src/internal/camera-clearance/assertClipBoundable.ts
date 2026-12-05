import { IAutoMovieClip, IAutoMovieTrack } from "@automovie/interface";

import { clipLoopIsClosed } from "./clipLoopIsClosed";

/**
 * Refuse a clip whose interpolation or loop seam escapes its endpoint bound.
 */
export function assertClipBoundable(
  clip: IAutoMovieClip,
  rotationMatters: boolean,
  seam: string,
): void {
  if (
    clip.tracks.some(
      (track: IAutoMovieTrack): boolean =>
        track.interpolation === "cubicspline",
    )
  )
    throw new Error(
      `camera clearance cannot conservatively bound clip "${clip.id}" with cubicspline interpolation; use linear or step interpolation`,
    );
  if (!clipLoopIsClosed(clip, rotationMatters))
    throw new Error(
      `camera clearance cannot conservatively bound clip "${clip.id}" across an open loop seam; close ${seam}`,
    );
}
