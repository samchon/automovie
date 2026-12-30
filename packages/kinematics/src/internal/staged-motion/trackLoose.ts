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

/** Follow each site on a loose part that some frames read, once for all frames on one site. */
export function trackLoose(
  { motion, loose }: IPlayback,
  frames: readonly IAutoMovieResolvedFrame[],
  along?: IAutoMovieStagedCurve,
): readonly ILooseTrack[] {
  const sites: Map<string, IAutoMovieResolvedFrameLoose[]> = new Map();
  for (const frame of new Set(frames)) {
    if (frame.type !== "loose") continue;
    const key: string = `${frame.body} ${frame.site}`;
    sites.set(key, [...(sites.get(key) ?? []), frame]);
  }
  let grip = along;
  return [...sites.values()].flatMap((standing): readonly ILooseTrack[] => {
    const { body, site } = standing[0]!;
    const { rig, sites: places } = motion.bodies[body]!.rig;
    const part: number = places[site]!.loose;
    const [{ on }, matter] = [rig.sites![site]!, rig.loose![part]!];
    // A rig with a site on a set of joints or a loose site without a part is refused where it is read.
    if (on.type !== "loose" || matter.type === "joints") return [];
    const blocks: readonly ILooseSpan[] = loose[body]![part]!;
    if (matter.type === "cord" && grip) {
      const slide = followGrip(matter, blocks, grip);
      // Only the first cord end takes the grip, as in holdsOfLoose.
      grip = undefined;
      return [{ body, frames: standing, blocks, sites: [], slide }];
    }
    const followed = AutoMovieGeometryLooseSiteOperations.followLooseSite(
      matter,
      on.points,
      blocks.map(({ block }) => block),
      on.rotation,
    );
    return [{ body, frames: standing, blocks, sites: followed }];
  });
}
