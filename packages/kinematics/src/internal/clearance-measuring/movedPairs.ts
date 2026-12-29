import type {
  IAutoMovieResolvedPartedPieces,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { frameParts } from "../motion-measuring/frameParts";
import { equalCurves } from "../staged-motion/equalCurves";

/**
 * Tell whether two links move otherwise to each other in one movement than in another one of the
 * same staging.
 *
 * They do not where both keep their way to something that carries them, be it a link, a holder or the
 * world. So what a body takes along keeps its distances, wherever that body goes. The numbers
 * themselves are compared, so a joint that stands still in both by the same numbers has not moved.
 *
 * @param before The earlier movement, or `null` when there is none and every pair counts as moved.
 */
export function movedPairs(
  { bodies, statements }: IAutoMovieResolvedStaging,
  before: readonly IAutoMovieResolvedPieces[] | null,
  after: readonly IAutoMovieResolvedPieces[],
): (a: ILinkName, b: ILinkName) => boolean {
  if (before === null) return () => true;
  if (before === after) return () => false;
  const earlier: readonly (readonly IAutoMovieResolvedPieces[])[] = entriesOf(
    before,
  );
  const later: readonly (readonly IAutoMovieResolvedPieces[])[] = entriesOf(
    after,
  );
  const carriers: Map<number, Set<number>> = new Map();
  const links: number = bodies.reduce(
    (most, { rig }) => Math.max(most, rig.links.length),
    1,
  );
  return (a, b) => {
    const [one, other] = [carriersOf(a), carriersOf(b)];
    const [few, many] = one.size <= other.size ? [one, other] : [other, one];
    for (const carrier of few) if (many.has(carrier)) return false;
    return true;
  };

  function entriesOf(
    pieces: readonly IAutoMovieResolvedPieces[],
  ): readonly (readonly IAutoMovieResolvedPieces[])[] {
    const own: IAutoMovieResolvedPieces[][] = bodies.map(() => []);
    for (const piece of pieces) own[piece.body]?.push(piece);
    return own;
  }

  /** The link itself and everything above it to which it keeps its way. The world is -1. */
  function carriersOf({ body, link }: ILinkName): ReadonlySet<number> {
    const name: number = body * links + link;
    const known: ReadonlySet<number> | undefined = carriers.get(name);
    if (known !== undefined) return known;
    // In a ring of bodies that hold each other nobody is asked twice.
    const own: Set<number> = new Set([name]);
    carriers.set(name, own);
    const ones: readonly IAutoMovieResolvedPieces[] = earlier[body]!;
    const others: readonly IAutoMovieResolvedPieces[] = later[body]!;
    if (!haveSameTimes(ones, others)) return own;
    const { count, first, parent } = bodies[body]!.rig.links[link]!;
    if (
      !ones.every((one, index) => keepsJoint(one, others[index]!, first, count))
    )
      return own;
    const forms = bodies[body]!.rig.rig?.links[link]?.forms;
    if (forms?.length) {
      const channels = new Set(forms.map(({ channel }) => channel));
      const { coordinates } = bodies[body]!.rig;
      for (let c: number = 0; c < coordinates.length; ++c) {
        if (!channels.has(coordinates[c]!.of)) continue;
        if (!ones.every((one, index) => keepsJoint(one, others[index]!, c, 1)))
          return own;
      }
    }
    const above: ReadonlySet<number> | null = parent >= 0
      ? carriersOf({ body, link: parent })
      : carriersOfRoot(ones, others, body);
    if (above === null) return own;
    if (
      !ones.some((one) => partOf(one, link)) &&
      !others.some((one) => partOf(one, link))
    ) {
      for (const carrier of above) own.add(carrier);
      return own;
    }
    // A link that comes off is carried before and lies in the world behind, so only the world counts for both.
    if (
      above.has(WORLD) &&
      ones.every((one, index) => isSamePart(partOf(one, link), partOf(others[index]!, link)))
    )
      own.add(WORLD);
    return own;
  }

  /** What a root keeps its way to, or `null` for nothing. */
  function carriersOfRoot(
    ones: readonly IAutoMovieResolvedPieces[],
    others: readonly IAutoMovieResolvedPieces[],
    body: number,
  ): ReadonlySet<number> | null {
    const isKept: boolean = ones.every((one, index) => {
      const other: IAutoMovieResolvedPieces = others[index]!;
      return one === other ||
        (one.holder === other.holder && isEqual(one.place, other.place) && isEqual(one.attitude, other.attitude));
    });
    if (!isKept) return null;
    const holders: Map<number, ILinkName> = new Map();
    for (const { holder } of ones)
      if (holder >= 0)
        for (const frame of statements[holder]!.frames.slice(0, 2))
          for (const part of frameParts(frame))
            if (part.type === "fixed" && part.body >= 0 && part.body !== body)
              holders.set(part.body * links + part.link, part);
    const held: readonly ReadonlySet<number>[] = [...holders.values()].map(
      carriersOf,
    );
    // One link that holds it all the time takes it along. Under several ones only the world is common.
    if (held.length === 1 && ones.every(({ holder }) => holder >= 0))
      return held[0]!;
    return held.every((one) => one.has(WORLD)) ? ONLY_WORLD : null;
  }
}

/** A link of a body by its numbers. */
interface ILinkName {
  readonly body: number;
  readonly link: number;
}

const WORLD: number = -1;
const ONLY_WORLD: ReadonlySet<number> = new Set([WORLD]);

function haveSameTimes(
  ones: readonly IAutoMovieResolvedPieces[],
  others: readonly IAutoMovieResolvedPieces[],
): boolean {
  return ones.length === others.length && ones.every((
    { interval: { start, end } },
    index,
  ) => {
    const { interval } = others[index]!;
    return start === interval.start && end === interval.end;
  });
}

/** Whether the coordinates of one joint are the same in two entries. */
function keepsJoint(
  one: IAutoMovieResolvedPieces,
  other: IAutoMovieResolvedPieces,
  first: number,
  count: number,
): boolean {
  if (one === other) return true;
  for (let at: number = first; at < first + count; ++at) {
    const curve: IAutoMovieStagedCurve | null = one.coordinates[at]!;
    if (!isEqual(curve, other.coordinates[at]!)) return false;
    if (curve === null && one.still[at] !== other.still[at]) return false;
  }
  return true;
}

function partOf(
  { parted }: IAutoMovieResolvedPieces,
  link: number,
): IAutoMovieResolvedPartedPieces | undefined {
  return parted?.find((own) => own.link === link);
}

function isSamePart(
  one: IAutoMovieResolvedPartedPieces | undefined,
  other: IAutoMovieResolvedPartedPieces | undefined,
): boolean {
  return one === undefined || other === undefined
    ? one === other
    : equalCurves(one.place, other.place) && equalCurves(one.attitude, other.attitude);
}

function isEqual(
  a: IAutoMovieStagedCurve | null,
  b: IAutoMovieStagedCurve | null,
): boolean {
  return a === null || b === null ? a === b : equalCurves(a, b);
}
