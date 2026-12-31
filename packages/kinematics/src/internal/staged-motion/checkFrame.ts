import type {
  IAutoMovieResolvedFrame,
  IAutoMovieStagedMotion,
} from "@automovie/interface";

import type { ReportDamage } from "./ReportDamage";
import { pointsAt } from "./pointsAt";

/** Test that a frame of a relation names bodies, links, sites and instants of the motion. */
export function checkFrame(
  motion: IAutoMovieStagedMotion,
  frame: IAutoMovieResolvedFrame,
  segments: readonly (string | number)[],
  report: ReportDamage,
  ancestors?: Set<IAutoMovieResolvedFrame>,
): void {
  if (frame.type === "derived") {
    ancestors ??= new Set();
    if (ancestors.has(frame)) {
      report(segments, frame.rule.type, "An acyclic derived frame reference");
      return;
    }
    ancestors.add(frame);
    frame.of.forEach((one, index) =>
      checkFrame(motion, one, [...segments, "of", index], report, ancestors),
    );
    ancestors.delete(frame);
    frame.bodies.forEach((body, index) => {
      if (!pointsAt(body, motion.bodies.length))
        report([...segments, "bodies", index], body, `The number of one of ${motion.bodies.length} bodies`);
    });
    if (frame.moment !== -1 && !pointsAt(frame.moment, motion.instants.length))
      report([...segments, "moment"], frame.moment, `-1 or the number of one of ${motion.instants.length} instants`);
    return;
  }
  if (frame.type === "fixed" && frame.body === -1) {
    if (frame.link !== -1)
      report([...segments, "link"], frame.link, "-1 for a frame of the world");
    else if (frame.site !== -1)
      report([...segments, "site"], frame.site, "-1 for a frame of the world");
    return;
  }
  if (!pointsAt(frame.body, motion.bodies.length))
    return report([...segments, "body"], frame.body, `The number of one of ${motion.bodies.length} bodies`);
  const { links, sites } = motion.bodies[frame.body]!.rig;
  if (frame.type === "loose") {
    if (!pointsAt(frame.site, sites.length) || sites[frame.site]!.loose < 0)
      report([...segments, "site"], frame.site, "The number of a site on a loose part");
    return;
  }
  if (!pointsAt(frame.link, links.length))
    report([...segments, "link"], frame.link, `The number of one of ${links.length} links`);
  else if (
    frame.site !== -1 &&
    (!pointsAt(frame.site, sites.length) ||
    sites[frame.site]!.link !== frame.link)
  )
    report([...segments, "site"], frame.site, `-1 or the number of a site on link ${frame.link}`);
}
