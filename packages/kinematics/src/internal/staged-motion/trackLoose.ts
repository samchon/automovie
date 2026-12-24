import { AutoMovieGeometryLooseSiteOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameLoose,
} from "@automovie/interface";

import type { ILooseSpan } from "./ILooseSpan";
import type { ILooseTrack } from "./ILooseTrack";
import type { IPlayback } from "./IPlayback";

/** Follow each site on a loose part that some frames read, once for all frames on one site. */
export function trackLoose(
  { motion, loose }: IPlayback,
  frames: readonly IAutoMovieResolvedFrame[],
): readonly ILooseTrack[] {
  const sites: Map<string, IAutoMovieResolvedFrameLoose[]> = new Map();
  for (const frame of new Set(frames)) {
    if (frame.type !== "loose") continue;
    const key: string = `${frame.body} ${frame.site}`;
    sites.set(key, [...(sites.get(key) ?? []), frame]);
  }
  return [...sites.values()].flatMap((standing) => {
    const { body, site } = standing[0]!;
    const { rig, sites: places } = motion.bodies[body]!.rig;
    const part: number = places[site]!.loose;
    const [{ on }, matter] = [rig.sites![site]!, rig.loose![part]!];
    // A rig with a site on a set of joints or a loose site without a part is refused where it is read.
    if (on.type !== "loose" || matter.type === "joints") return [];
    const blocks: readonly ILooseSpan[] = loose[body]![part]!;
    return [{ body, frames: standing, blocks, sites: AutoMovieGeometryLooseSiteOperations.followLooseSite(matter, on.points, blocks.map((
      { block },
    ) => block), on.rotation) }];
  });
}
