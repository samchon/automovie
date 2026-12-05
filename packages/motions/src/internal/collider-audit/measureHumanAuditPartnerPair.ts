import { AutoMovieEngineSchedule } from "@automovie/engine";
import type { IAutoMovieMotionHumanAuditPartner } from "@automovie/interface";

import type { IEnteringFrame } from "./auto-movie-motion-human-audit-tangle-margin/IEnteringFrame";
import type { IReading } from "./auto-movie-motion-human-audit-tangle-margin/IReading";
import { NANOMETRE } from "./auto-movie-motion-human-audit-tangle-margin/NANOMETRE";
import { prepareEnteringReadings } from "./auto-movie-motion-human-audit-tangle-margin/prepareEnteringReadings";
import type { IHumanAuditPartnerPlaced } from "./IHumanAuditPartnerPlaced";

/**
 * Keep each body's worst directed overlap of two placed people in pair order.
 *
 * A directed part pair read at a sample is next read at the first sample its
 * margin does not certify (`advanceGrid`). Samples where the two people's
 * boxes are apart are not read: no part pair can read a depth there, so its
 * record cannot grow. A part pair gets its record when first read.
 *
 * @param one The first person, placed, with a frame at every sample `meets`.
 * @param other The second person, placed, likewise.
 * @param times The audit samples, seconds.
 * @param meets Per sample, 1 where the two people's boxes meet.
 * @returns The worst overlap and every kept pair, deepest first.
 */
export function measureHumanAuditPartnerPair(
  one: IHumanAuditPartnerPlaced,
  other: IHumanAuditPartnerPlaced,
  times: readonly number[],
  meets: Uint8Array,
): IAutoMovieMotionHumanAuditPartner.IResult {
  const pairs: IAutoMovieMotionHumanAuditPartner.IPair[] = [];
  const directions: IDirection[] = [
    [one, other],
    [other, one],
  ].map(
    ([from, to]: IHumanAuditPartnerPlaced[]): IDirection => ({
      from: from!,
      to: to!,
      read: prepareEnteringReadings(from!.model, to!.model),
      records: new Array(from!.model.parts.length * to!.model.parts.length),
    }),
  );
  for (let k: number = 0; k < times.length; k++) {
    if (meets[k] === 0) continue;
    for (const direction of directions) {
      const { from, to, read, records }: IDirection = direction;
      for (const { index, base, apart, depth, pair } of read(
        from.frames[k]!,
        to.frames[k]!,
        (index: number): boolean => k >= (records[index]?.due ?? 0),
      )) {
        // A pair read here cannot add to its record while both segments
        // travel less than its base plus the depth recorded for it (the
        // nanometre a depth must pass to be recorded at all, before any); a
        // pair whose bounding spheres were apart is not read before the two
        // travel the gap between them.
        const record: IPairRecord = (records[index] ??= prepareRecord(
          direction,
          index,
          times.length,
        ));
        record.recorded = Math.max(record.recorded, depth);
        record.due = record.advance(k, apart ? base : base + record.recorded);
        if (pair === undefined) continue;
        const found: IAutoMovieMotionHumanAuditPartner.IPair = {
          subject: from.person.subject,
          part: pair.a,
          other: to.person.subject,
          into: pair.b,
          depth,
          time: times[k]!,
        };
        // A subject's part is kept once for the bone of the other it enters.
        const place: number = pairs.findIndex(
          (p: IAutoMovieMotionHumanAuditPartner.IPair): boolean =>
            p.subject === found.subject &&
            p.part === found.part &&
            p.into === found.into,
        );
        if (place < 0) pairs.push(found);
        else if (depth > pairs[place]!.depth) pairs[place] = found;
      }
    }
  }
  pairs.sort(
    (
      x: IAutoMovieMotionHumanAuditPartner.IPair,
      y: IAutoMovieMotionHumanAuditPartner.IPair,
    ): number => y.depth - x.depth,
  );
  const top: IAutoMovieMotionHumanAuditPartner.IPair | undefined = pairs[0];
  return {
    worst:
      top === undefined
        ? { value: 0, time: 0, where: "none" }
        : {
            value: top.depth,
            time: top.time,
            where: `${top.subject} ${top.part} in ${top.other} ${top.into}`,
          },
    pairs,
  };
}

/**
 * A directed pair's first record: due now, the nanometre a first depth must
 * pass, and its advance over the grid, whose bound is how far its two
 * segments can have moved.
 */
function prepareRecord(
  { from, to }: IDirection,
  index: number,
  samples: number,
): IPairRecord {
  const i: number = Math.floor(index / to.model.parts.length);
  const j: number = index % to.model.parts.length;
  return {
    due: 0,
    recorded: NANOMETRE,
    advance: AutoMovieEngineSchedule.prepareAdvanceGrid(
      samples - 1,
      (a: number, b: number): number =>
        from.travelled[b]![i]! -
        from.travelled[a]![i]! +
        (to.travelled[b]![j]! - to.travelled[a]![j]!),
    ),
  };
}

/**
 * One direction of the reading, the first person's probes in the second's
 * segments, with each directed pair's record by its index once read.
 */
interface IDirection {
  from: IHumanAuditPartnerPlaced;
  to: IHumanAuditPartnerPlaced;
  read: (
    from: IEnteringFrame,
    to: IEnteringFrame,
    due?: (index: number) => boolean,
  ) => IReading[];
  records: (IPairRecord | undefined)[];
}

/**
 * One directed pair's record over the grid: the sample it is next due, the
 * greatest depth it read (or the nanometre a first record must pass) and its
 * advance over the grid.
 */
interface IPairRecord {
  due: number;
  recorded: number;
  advance: (at: number, margin: number) => number;
}
