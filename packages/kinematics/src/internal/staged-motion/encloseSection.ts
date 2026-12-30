import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedLoose,
} from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IBoundChain } from "./IBoundChain";
import type { IEnclosedSection } from "./IEnclosedSection";
import type { IHeldSpan } from "./IHeldSpan";
import type { ILinkMaps } from "./ILinkMaps";
import type { ILinkRates } from "./ILinkRates";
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
 * Widen the boxes of the links of a body, and that of its loose parts, over a section that
 * has no knot inside.
 *
 * A stored part in the axes of a link lies in a box there, so it moves as a solid of that
 * link, and its own speed is added. To the acceleration its own one is added and that of a
 * point that moves in turning axes, `2 w v`.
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
  boxesOnly: boolean = false,
  beginsOverride?: AutoMovieKinematicsTreeSweep.ISweep,
  askedLinks?: readonly number[],
  lastSweepLinks?: Int32Array,
  lastActiveCoords?: Int32Array,
  placeAt?: (second: number, side: "left" | "right") => AutoMovieKinematicsTreeSweep.ISweep,
): IEnclosedSection {
  const { start, end } = interval;
  const seconds: number = end - start;
  const rows: readonly ILinkRates[] | null = seconds > 0
    ? boundLinks(chain, interval, boxesOnly)
    : null;
  if (seconds > 0 && !rows) {
    const middle: number = start + seconds / 2;
    if (halvings === 0 || middle <= start || middle >= end)
      return { failed: interval, rates: [] };
    const early: IEnclosedSection = encloseSection(
      chain,
      loose,
      sizes,
      { start, end: middle },
      [sides[0], "left"],
      boxes,
      free,
      halvings - 1,
      boxesOnly,
      beginsOverride,
      askedLinks,
      lastSweepLinks,
      lastActiveCoords,
      placeAt,
    );
    if (early.failed) return early;
    const late: IEnclosedSection = encloseSection(
      chain,
      loose,
      sizes,
      { start: middle, end },
      ["right", sides[1]],
      boxes,
      free,
      halvings - 1,
      boxesOnly,
      early.endSweep,
      askedLinks,
      lastSweepLinks,
      lastActiveCoords,
      placeAt,
    );
    return late.failed
      ? late
      : {
          failed: null,
          rates: boxesOnly
            ? []
            : early.rates.map(([begin], link) => [begin, late.rates[link]![1]]),
          ...(late.endSweep !== undefined && { endSweep: late.endSweep }),
        };
  }
  const begins: AutoMovieKinematicsTreeSweep.ISweep =
    beginsOverride ??
    (placeAt
      ? placeAt(start, sides[0])
      : placeLast(chain, start, sides[0], lastSweepLinks, lastActiveCoords));
  const ends: AutoMovieKinematicsTreeSweep.ISweep =
    seconds === 0 && sides[0] === sides[1]
      ? begins
      : placeAt
        ? placeAt(end, sides[1])
        : placeLast(chain, end, sides[1], lastSweepLinks, lastActiveCoords);
  const nLinks: number = sizes.length;
  const maps: ILinkMaps[] = new Array<ILinkMaps>(nLinks);
  if (askedLinks !== undefined && boxesOnly) {
    for (let i: number = 0; i < askedLinks.length; ++i) {
      const link: number = askedLinks[i]!;
      const map: ILinkMaps = mapLink(begins, ends, link, seconds, true);
      maps[link] = map;
      const solids: readonly ISolidSize[] = sizes[link]!;
      const linkRates: ILinkRates | null = rows ? rows[link]! : null;
      const box: MotionBox = boxes[link]!;
      for (let s: number = 0; s < solids.length; ++s)
        encloseSolid(solids[s]!, map, linkRates, box, true);
    }
    return { failed: null, rates: [], endSweep: ends };
  }
  for (let link: number = 0; link < nLinks; ++link) {
    const map: ILinkMaps = mapLink(begins, ends, link, seconds, boxesOnly);
    maps[link] = map;
    const solids: readonly ISolidSize[] = sizes[link]!;
    const linkRates: ILinkRates | null = rows ? rows[link]! : null;
    const box: MotionBox = boxes[link]!;
    for (let s: number = 0; s < solids.length; ++s)
      encloseSolid(solids[s]!, map, linkRates, box, boxesOnly);
  }

  for (let i: number = 0; i < loose.length; ++i) {
    const block: IAutoMovieStagedLoose = loose[i]!;
    if (
      seconds > 0 ? block.interval.start >= end || block.interval.end <= start : !holdsAt(block.interval, start, sides[0])
    )
      continue;
    const own: MotionBox = encloseLoose(block, interval, sides);
    if (block.link < 0) {
      free.join(own);
      continue;
    }
    const points: Float64Array = boxCorners(own.least, own.most);
    let squared: number = 0;
    for (let at: number = 0; at < points.length; at += 3) {
      const px: number = points[at]!;
      const py: number = points[at + 1]!;
      const pz: number = points[at + 2]!;
      const sq: number = px * px + py * py + pz * pz;
      if (sq > squared) squared = sq;
    }
    const lever: number = Math.sqrt(squared);
    const carried: MotionBox = new MotionBox();
    encloseSolid(
      { points, radius: 0, disc: null, lever, arm: lever },
      maps[block.link]!,
      rows ? rows[block.link]! : null,
      carried,
      boxesOnly,
    );
    free.join(
      boxesOnly
        ? { least: carried.least, most: carried.most }
        : {
            least: carried.least,
            most: carried.most,
            speed: carried.speed + own.speed,
            acceleration: carried.acceleration + own.acceleration + 2 * carried.turn * own.speed,
          },
    );
  }
  if (boxesOnly) return { failed: null, rates: [], endSweep: ends };
  const outRates: (readonly [Float64Array, Float64Array])[] = new Array(nLinks);
  for (let link: number = 0; link < nLinks; ++link) {
    const r = maps[link]!.rates;
    outRates[link] = [r[0]!, r[r.length - 1]!];
  }
  return { failed: null, rates: outRates, endSweep: ends };
}

/**
 * How often a section is halved whose attitude has no bound. A piece of an attitude turns
 * by half a turn at most and keeps half its length, so an eighth of it is far from a length
 * of 0. The limit only ends the work on damaged numbers.
 */
const HALVINGS: number = 8;

/** The links of the last body of a chain with their velocities. Of its holders only the way to it is placed. */
function placeLast(
  chain: readonly IBoundChain[],
  second: number,
  side: "left" | "right",
  lastSweepLinks?: Int32Array,
  lastActiveCoords?: Int32Array,
): AutoMovieKinematicsTreeSweep.ISweep {
  const lastIndex: number = chain.length - 1;
  return chain.reduce<AutoMovieKinematicsTreeSweep.ISweep | null>(
    (holder, { rig, curves }, index) => {
      const next: IBoundChain | undefined = chain[index + 1];
      const isLast: boolean = index === lastIndex;
      return placeBody(
        rig,
        curves,
        second,
        side,
        true,
        holder,
        undefined,
        undefined,
        next ? Int32Array.of(next.curves.link) : lastSweepLinks,
        isLast ? lastActiveCoords : undefined,
      );
    },
    null,
  )!;
}
