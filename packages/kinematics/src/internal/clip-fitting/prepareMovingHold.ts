import type { IAutoMovieSampledChannel, IAutoMovieTrack } from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import type { ClipFrameReader } from "./ClipFrameReader";
import type { IClipLink } from "./IClipLink";
import type { IClipTouch } from "./IClipTouch";
import type { IContactPiece } from "./IContactPiece";
import { listTouchLinks } from "./listTouchLinks";
import { prepareClipFrames } from "./prepareClipFrames";
import { prepareTouchMotion } from "./prepareTouchMotion";
import { seeRigTouch } from "./seeRigTouch";

type Plan = ReturnType<typeof listTouchLinks>;

interface IReader {
  readonly point: number;
  readonly support: number;
  readonly plan: Plan;
  readonly frame: ClipFrameReader;
}

/**
 * Keep one live packed path pair. Readers and interval coefficients belong
 * to source tracks, so even interleaved pairs share the same key storage.
 * Each point offset still has its own velocity enclosure.
 */
export function prepareMovingHold(
  clip: AutoMovieKinematicsClipFitting.IProps["clip"],
  links: readonly IClipLink[],
  scale: number,
) {
  const tracks = new Map<IAutoMovieTrack, IAutoMovieTrack>();
  const curves: NonNullable<Plan["curves"]> = new Map();
  const readers = new Map<IAutoMovieTrack, (time: number) => IAutoMovieSampledChannel>();
  const own = (track: IAutoMovieTrack | null) => {
    if (!track) return null;
    const known = tracks.get(track);
    if (known) return known;
    const copy = { ...track, times: track.times.slice(), values: track.values.slice() };
    tracks.set(track, copy);
    return copy;
  };
  const empty = new Float64Array();
  let current: IReader | undefined;
  let source: IClipTouch | undefined;
  let parts: Generator<IContactPiece> | undefined;
  let piece: IContactPiece | undefined;
  return (touch: IClipTouch, start: number) => {
    const point = touch.point.link;
    const support = touch.support.link;
    if (!current || point !== current.point || support !== current.support) {
      const path = listTouchLinks(links, touch, false);
      const packed = path.links.map((link) => ({
        ...link, translation: own(link.translation), scale: own(link.scale), rotation: own(link.rotation),
      }));
      const plan = { ...path, links: packed, curves };
      current = { point, support, plan, frame: prepareClipFrames(clip, packed, [], readers) };
    }
    const { plan, frame } = current;
    if (!parts || source !== touch || !piece || start < piece.start) {
      source = touch;
      parts = prepareTouchMotion(plan, touch, clip.duration);
      piece = parts.next().value;
    }
    while (piece && start >= piece.end) piece = parts.next().value;
    const relative = {
      ...touch, point: { ...touch.point, link: plan.point }, support: { ...touch.support, link: plan.support },
    };
    return {
      piece,
      factor: touch.entry.scale ?? scale,
      at: (time: number, incoming: boolean) =>
        seeRigTouch(relative, frame(time, false, incoming ? start : undefined), empty, scale),
    };
  };
}
