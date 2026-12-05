import { AutoMovieEngineSchedule } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanAuditPartner,
  IAutoMovieMotionHumanAuditTangleModel,
} from "@automovie/interface";
import { prepareHumanColliderPlacement } from "../collider-placement/prepareHumanColliderPlacement";
import { readHumanAuditSampleTimes } from "../motion-audit-timing/readHumanAuditSampleTimes";
import type { EnteringFrame as AutoMovieMotionHumanAuditTangleMarginEnteringFrame } from "./auto-movie-motion-human-audit-tangle-margin/EnteringFrame";
import { prepareEnteringFrame } from "./auto-movie-motion-human-audit-tangle-margin/prepareEnteringFrame";
import type { IEnteringFrame as IAutoMovieMotionHumanAuditTangleMarginEnteringFrame } from "./auto-movie-motion-human-audit-tangle-margin/IEnteringFrame";
import { prepareTravel as autoMovieMotionHumanAuditTangleMarginPrepareTravel } from "./auto-movie-motion-human-audit-tangle-margin/prepareTravel";
import { prepareEnteringReadings } from "./auto-movie-motion-human-audit-tangle-margin/prepareEnteringReadings";
import { NANOMETRE as AUTO_MOVIE_MOTION_HUMAN_AUDIT_TANGLE_MARGIN_NANOMETRE } from "./auto-movie-motion-human-audit-tangle-margin/NANOMETRE";

/** Keep each body's worst directed overlap in pair order. */
export function measureHumanAuditPartnerContact(
  motion: IAutoMovieMotionHumanAuditMotion,
  one: IAutoMovieMotionHumanAuditPartner.IPerson,
  other: IAutoMovieMotionHumanAuditPartner.IPerson,
  rate: number = 24,
): IAutoMovieMotionHumanAuditPartner.IResult {
  const pairs: IAutoMovieMotionHumanAuditPartner.IPair[] = [];
  const times: number[] = readHumanAuditSampleTimes(
    0,
    motion.end,
    rate,
  );

  // Each person's placed segments at every instant and each segment's
  // travel to it: a directed pair read at an instant is next read at the
  // first instant its margin does not certify (`advanceGrid`).
  const people: IPerson[] = [one, other].map(
    (person: IAutoMovieMotionHumanAuditPartner.IPerson): IPerson => {
      const model: IAutoMovieMotionHumanAuditTangleModel.IModel =
        person.body.tangle;
      const frame: AutoMovieMotionHumanAuditTangleMarginEnteringFrame =
        prepareEnteringFrame(model);
      const place: ReturnType<typeof prepareHumanColliderPlacement> =
        prepareHumanColliderPlacement(person.body);
      const bonesAt: ReturnType<IAutoMovieMotionHumanAuditMotion["bones"]> =
        motion.bones(person.subject);
      const frames: IAutoMovieMotionHumanAuditTangleMarginEnteringFrame[] =
        times.map(
          (t: number): IAutoMovieMotionHumanAuditTangleMarginEnteringFrame =>
            frame(place(bonesAt(t))),
        );
      return {
        person,
        model,
        frames,
        travelled: autoMovieMotionHumanAuditTangleMarginPrepareTravel(model)(
          frames.map(({ placed }) => placed),
        ),
      };
    },
  );
  const directions: IDirection[] = [
    [people[0]!, people[1]!],
    [people[1]!, people[0]!],
  ].map(
    ([from, to]: IPerson[]): IDirection => ({
      from: from!,
      to: to!,
      read: prepareEnteringReadings(
        from!.model,
        to!.model,
      ),
      // Each directed pair's record, by the pair's index: the instant it is
      // next due, the greatest depth it read (or the nanometre a first
      // record must pass) and its advance over the grid, whose bound is how
      // far its two segments can have moved.
      records: Array.from(
        { length: from!.model.parts.length * to!.model.parts.length },
        (_: unknown, index: number): IPairRecord => {
          const i: number = Math.floor(index / to!.model.parts.length);
          const j: number = index % to!.model.parts.length;
          return {
            due: 0,
            recorded: AUTO_MOVIE_MOTION_HUMAN_AUDIT_TANGLE_MARGIN_NANOMETRE,
            advance: AutoMovieEngineSchedule.prepareAdvanceGrid(
              times.length - 1,
              (a: number, b: number): number =>
                from!.travelled[b]![i]! -
                from!.travelled[a]![i]! +
                (to!.travelled[b]![j]! - to!.travelled[a]![j]!),
            ),
          };
        },
      ),
    }),
  );
  for (let k: number = 0; k < times.length; k++)
    for (const { from, to, read, records } of directions) {
      for (const { index, base, apart, depth, pair } of read(
        from.frames[k]!,
        to.frames[k]!,
        (index: number): boolean => k >= records[index]!.due,
      )) {
        // A pair read here cannot add to its record while both segments
        // travel less than its base plus the depth recorded for it (the
        // nanometre a depth must pass to be recorded at all, before
        // any); a pair whose bounding spheres were apart is not read
        // before the two travel the gap between them.
        const record: IPairRecord = records[index]!;
        record.recorded = Math.max(record.recorded, depth);
        record.due = record.advance(
          k,
          apart ? base : base + record.recorded,
        );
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
 * One person as the walk reads them: their model, their placed segments at
 * every grid instant and each segment's travel to it.
 */
interface IPerson {
  person: IAutoMovieMotionHumanAuditPartner.IPerson;
  model: IAutoMovieMotionHumanAuditTangleModel.IModel;
  frames: IAutoMovieMotionHumanAuditTangleMarginEnteringFrame[];
  travelled: Float64Array[];
}

/**
 * One direction of the reading, the first person's probes in the second's
 * segments, with each directed pair's place among those kept (-1 for none), its
 * next due instant and its record (the greatest depth it read, or the nanometre
 * a first record must pass) by its index.
 */
interface IDirection {
  from: IPerson;
  to: IPerson;
  read: ReturnType<
    typeof prepareEnteringReadings
  >;
  records: IPairRecord[];
}

/**
 * One directed pair's record over the grid.
 */
interface IPairRecord {
  due: number;
  recorded: number;
  advance: (at: number, margin: number) => number;
}
