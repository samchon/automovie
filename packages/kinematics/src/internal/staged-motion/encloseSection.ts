import type { IAutoMovieMotionInterval, IAutoMovieStagedLoose } from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IFrameRates } from "../least-work/IFrameRates";
import type { IBoundChain } from "./IBoundChain";
import type { IHeldSpan } from "./IHeldSpan";
import type { ILinkMaps } from "./ILinkMaps";
import type { ISolidSize } from "./ISolidSize";
import { MotionBox } from "./MotionBox";
import { boundLinks } from "./boundLinks";
import { boxCorners } from "./boxCorners";
import { encloseLoose } from "./encloseLoose";
import { encloseSolid } from "./encloseSolid";
import { holdsAt } from "./holdsAt";
import { mapLink } from "./mapLink";
import { placeBody } from "./placeBody";

/**
 * How often a section is halved whose attitude has no bound. A piece of an attitude turns
 * by half a turn at most and keeps half its length, so an eighth of it is far from a length
 * of 0. The limit only ends the work on damaged numbers.
 */
const HALVINGS: number = 8;

/**
 * Widen the boxes of the links of a body, and that of its loose parts, over a section that
 * has no knot inside. The section is answered in which no bound of an attitude was found, or
 * `null`.
 *
 * A stored part in the axes of a link lies in a box there, so it moves as a solid of that
 * link, and its own speed is added.
 *
 * @param sizes The solids of each link of the last body, its origin with them.
 */
export function encloseSection(
  chain: readonly IBoundChain[],
  loose: readonly IAutoMovieStagedLoose[],
  sizes: readonly (readonly ISolidSize[])[],
  interval: IAutoMovieMotionInterval,
  sides: IHeldSpan["sides"],
  boxes: readonly MotionBox[],
  free: MotionBox,
  halvings: number = HALVINGS,
): IAutoMovieMotionInterval | null {
  const { start, end } = interval;
  const seconds: number = end - start;
  const rows: readonly IFrameRates[] | null = seconds > 0 ? boundLinks(chain, interval) : null;
  if (seconds > 0 && !rows) {
    const middle: number = start + seconds / 2;
    if (halvings === 0 || middle <= start || middle >= end) return interval;
    return encloseSection(chain, loose, sizes, { start, end: middle }, [sides[0], "left"], boxes, free, halvings - 1)
      ?? encloseSection(chain, loose, sizes, { start: middle, end }, ["right", sides[1]], boxes, free, halvings - 1);
  }
  const [begins, ends] = [placeLast(chain, start, sides[0]), placeLast(chain, end, sides[1])];
  const maps: readonly ILinkMaps[] = sizes.map((_, link) => mapLink(begins, ends, link, seconds));
  for (const [link, solids] of sizes.entries())
    for (const size of solids) encloseSolid(size, maps[link]!, rows && rows[link]!, boxes[link]!);

  for (const block of loose) {
    if (seconds > 0 ? block.interval.start >= end || block.interval.end <= start : !holdsAt(block.interval, start, sides[0])) continue;
    const own: MotionBox = encloseLoose(block, interval, sides);
    if (block.link < 0) {
      free.join(own);
      continue;
    }
    const points: Float64Array = boxCorners(own.least, own.most);
    let lever: number = 0;
    for (let at: number = 0; at < points.length; at += 3) lever = Math.max(lever, Math.hypot(points[at]!, points[at + 1]!, points[at + 2]!));
    const carried: MotionBox = new MotionBox();
    encloseSolid({ points, radius: 0, disc: null, lever, arm: lever }, maps[block.link]!, rows && rows[block.link]!, carried);
    free.join({ least: carried.least, most: carried.most, speed: carried.speed + own.speed });
  }
  return null;
}

/** The links of the last body of a chain with their velocities. */
function placeLast(chain: readonly IBoundChain[], second: number, side: "left" | "right"): AutoMovieKinematicsTreeSweep.ISweep {
  return chain.reduce<AutoMovieKinematicsTreeSweep.ISweep | null>((holder, { rig, curves }) => placeBody(rig, curves, second, side, true, holder), null)!;
}
