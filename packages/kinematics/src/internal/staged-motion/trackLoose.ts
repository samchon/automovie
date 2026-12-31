import { AutoMovieGeometryLooseSiteOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameLoose,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseTrack } from "./ILooseTrack";
import type { IPlayback } from "./IPlayback";
import { followGrip } from "./followGrip";

type Follow = Parameters<typeof AutoMovieGeometryLooseSiteOperations.followLooseSites>;

interface ILooseBatch {
  readonly body: IAutoMovieResolvedFrameLoose["body"];
  readonly matter: Follow[0];
  readonly blocks: readonly ILooseSpan[];
  readonly sites: Follow[1][number][];
  readonly tracks: { index: number; frames: IAutoMovieResolvedFrameLoose[] }[];
}

/** Follow all requested sites of a part together, preserving first-read order. */
export function trackLoose(
  { motion, loose }: IPlayback,
  frames: readonly IAutoMovieResolvedFrame[],
  along?: IAutoMovieStagedCurve,
): readonly ILooseTrack[] {
  const sites: Map<string, IAutoMovieResolvedFrameLoose[]> = new Map();
  for (const frame of new Set(frames)) {
    if (frame.type !== "loose") continue;
    const key: string = `${frame.body} ${frame.site}`;
    const standing = sites.get(key);
    if (standing) standing.push(frame);
    else sites.set(key, [frame]);
  }
  const batches = new Map<string, ILooseBatch>();
  const tracks: ILooseTrack[] = [];
  let next = 0;
  let grip = along;
  for (const standing of sites.values()) {
    const { body, site } = standing[0]!;
    const { rig, sites: places } = motion.bodies[body]!.rig;
    const part: number = places[site]!.loose;
    const [{ on }, matter] = [rig.sites![site]!, rig.loose![part]!];
    // A rig with a site on a set of joints or a loose site without a part is refused where it is read.
    if (on.type !== "loose" || matter.type === "joints") continue;
    const blocks: readonly ILooseSpan[] = loose[body]![part]!;
    if (matter.type === "cord" && grip) {
      const slide = followGrip(matter, blocks, grip);
      // Only the first cord end takes the grip, as in holdsOfLoose.
      grip = undefined;
      tracks[next++] = { body, frames: standing, blocks, sites: [], slide };
      continue;
    }
    const key = `${body} ${part}`;
    let batch = batches.get(key);
    if (!batch) {
      batch = { body, matter, blocks, sites: [], tracks: [] };
      batches.set(key, batch);
    }
    batch.sites.push(on);
    batch.tracks.push({ index: next++, frames: standing });
  }
  for (const { body, matter, blocks, sites: requested, tracks: targets } of batches.values()) {
    const followed = AutoMovieGeometryLooseSiteOperations.followLooseSites(
      matter,
      requested,
      blocks.map(({ block }) => block),
    );
    for (let i = 0; i < targets.length; ++i) {
      const { index, frames: standing } = targets[i]!;
      tracks[index] = { body, frames: standing, blocks, sites: followed[i]! };
    }
  }
  return tracks;
}
