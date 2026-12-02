import { AutoMovieEngineSchedule } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanAuditPartner,
  IAutoMovieMotionHumanAuditTangleModel,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuditMotion } from "./AutoMovieMotionHumanAuditMotion";
import { AutoMovieMotionHumanAuditTangleMargin } from "./AutoMovieMotionHumanAuditTangleMargin";
import { prepareHumanColliderPlacement } from "../../posture/internal/HumanColliderPlacement";

/*
 * How deep two people's bodies pass into one another: the hand that sinks into
 * a partner's shoulder, the fist that ends inside a head, the two trunks of an
 * embrace run through each other.
 *
 * It is the two-body counterpart of the self-penetration audit and reads the
 * same probes against the same colliders, in both directions, since a small
 * part may lie wholly inside a large one whose own corners stay outside.
 * Nothing is removed from the reading: two bodies share no joint and no rest
 * pose, and a declared contact between them is a statement that the skins meet,
 * never that one body may enter the other. How much a pressed skin gives is the
 * caller's limit to state.
 */
export namespace AutoMovieMotionHumanAuditPartner {
  /*
   * Read how deep two people pass into each other over the whole motion.
   *
   * The result is the one reading both directions at every grid instant gives
   * (`AutoMovieMotionHumanAuditTangle.across` at each instant, each directed
   * pair keeping its deepest, first instant on a tie), from fewer pair
   * readings: a directed pair read at an instant is read again only at the
   * first instant its margin does not certify
   * (`AutoMovieMotionHumanAuditTangleMargin`, `advanceGrid`).
   *
   * The reading is at the grid's resolution and no finer. A film shows its
   * frames, and the default grid is the film's 24 a second, so a pass that
   * begins and ends between two frames is one no frame shows, and it is not
   * read; a caller that needs a finer reading passes a finer rate.
   * Parameter motion: The motion.
   * Parameter one: One person.
   * Parameter other: The other person.
   * Parameter rate: Grid samples per second.
   * Returns: The deepest pair and every pair.
   * When the rate is not positive.
   */
  export function measure(
    motion: IAutoMovieMotionHumanAuditMotion,
    one: IAutoMovieMotionHumanAuditPartner.IPerson,
    other: IAutoMovieMotionHumanAuditPartner.IPerson,
    rate: number = 24,
  ): IAutoMovieMotionHumanAuditPartner.IResult {
    const pairs: IAutoMovieMotionHumanAuditPartner.IPair[] = [];
    const times: number[] = AutoMovieMotionHumanAuditMotion.grid(0, motion.end, rate);

    // Each person's placed segments at every instant and each segment's
    // travel to it: a directed pair read at an instant is next read at the
    // first instant its margin does not certify (`advanceGrid`).
    const people: IPerson[] = [one, other].map(
      (person: IAutoMovieMotionHumanAuditPartner.IPerson): IPerson => {
        const model: IAutoMovieMotionHumanAuditTangleModel.IModel =
          person.body.tangle;
        const frame: AutoMovieMotionHumanAuditTangleMargin.EnteringFrame =
          AutoMovieMotionHumanAuditTangleMargin.prepareEnteringFrame(model);
        const place: ReturnType<typeof prepareHumanColliderPlacement> =
          prepareHumanColliderPlacement(person.body);
        const bonesAt: ReturnType<IAutoMovieMotionHumanAuditMotion["bones"]> =
          motion.bones(person.subject);
        const frames: AutoMovieMotionHumanAuditTangleMargin.IEnteringFrame[] =
          times.map(
            (t: number): AutoMovieMotionHumanAuditTangleMargin.IEnteringFrame =>
              frame(place(bonesAt(t))),
          );
        return {
          person,
          model,
          frames,
          travelled: AutoMovieMotionHumanAuditTangleMargin.prepareTravel(model)(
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
        read: AutoMovieMotionHumanAuditTangleMargin.prepareEnteringReadings(
          from!.model,
          to!.model,
        ),
        kept: new Int32Array(
          from!.model.parts.length * to!.model.parts.length,
        ).fill(-1),
        due: new Int32Array(from!.model.parts.length * to!.model.parts.length),
        recorded: new Float64Array(
          from!.model.parts.length * to!.model.parts.length,
        ).fill(AutoMovieMotionHumanAuditTangleMargin.NANOMETRE),
      }),
    );
    for (let k: number = 0; k < times.length; k++)
      for (const { from, to, read, kept, due, recorded } of directions) {
        const count: number = to.model.parts.length;
        for (const { index, base, apart, depth, pair } of read(
          from.frames[k]!,
          to.frames[k]!,
          (index: number): boolean => k >= due[index]!,
        )) {
          // A pair read here cannot add to its record while both segments
          // travel less than its base plus the depth recorded for it (the
          // nanometre a depth must pass to be recorded at all, before
          // any); a pair whose bounding spheres were apart is not read
          // before the two travel the gap between them.
          recorded[index] = Math.max(recorded[index]!, depth);
          const i: number = Math.floor(index / count);
          const j: number = index % count;
          due[index] = AutoMovieEngineSchedule.prepareAdvanceGrid(
            times.length - 1,
            (a: number, b: number): number =>
              from.travelled[b]![i]! -
              from.travelled[a]![i]! +
              (to.travelled[b]![j]! - to.travelled[a]![j]!),
          )(k, apart ? base : base + recorded[index]!);
          if (pair === undefined) continue;
          const found: IAutoMovieMotionHumanAuditPartner.IPair = {
            subject: from.person.subject,
            part: pair.a,
            other: to.person.subject,
            into: pair.b,
            depth,
            time: times[k]!,
          };
          const place: number = kept[index]!;
          if (place < 0) {
            kept[index] = pairs.length;
            pairs.push(found);
          } else if (depth > pairs[place]!.depth) pairs[place] = found;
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
}

/*
 * One person as the walk reads them: their model, their placed segments at
 * every grid instant and each segment's travel to it.
 */
interface IPerson {
  person: IAutoMovieMotionHumanAuditPartner.IPerson;
  model: IAutoMovieMotionHumanAuditTangleModel.IModel;
  frames: AutoMovieMotionHumanAuditTangleMargin.IEnteringFrame[];
  travelled: Float64Array[];
}

/*
 * One direction of the reading, the first person's probes in the second's
 * segments, with each directed pair's place among those kept (-1 for none), its
 * next due instant and its record (the greatest depth it read, or the nanometre
 * a first record must pass) by its index.
 */
interface IDirection {
  from: IPerson;
  to: IPerson;
  read: ReturnType<
    typeof AutoMovieMotionHumanAuditTangleMargin.prepareEnteringReadings
  >;
  kept: Int32Array;
  due: Int32Array;
  recorded: Float64Array;
}
