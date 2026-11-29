import {
  AutoMovieEngineSchedule,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanAuditPartner,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanColliders,
} from "@automovie/interface";

import { HumanColliders } from "../../posture/internal/HumanColliders";
import { AutoMovieMotionHumanAuditMotion as HumanAuditMotion } from "./AutoMovieMotionHumanAuditMotion";
import { AutoMovieMotionHumanAuditTangleMargin as Margin } from "./AutoMovieMotionHumanAuditTangleMargin";
import { AutoMovieMotionHumanAuditTangleModel as TangleModel } from "./AutoMovieMotionHumanAuditTangleModel";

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
   * With a `limit`, the reading also bounds every instant between the grid's,
   * so whether a pair passes deeper than the limit does not depend on where
   * the grid falls. A probe's depth in a segment grows no faster than the
   * probe and the segment's surface move toward each other, at most the two
   * segments' travel (`AutoMovieMotionHumanAuditTangleMargin`). Over an
   * interval from `a` to `b` whose two segments travel `T` in all, the depth at
   * an instant `t` is therefore at most `d(a) + T(a, t)` and at most `d(b) +
   * T(t, b)`, and since `T(a, t) + T(t, b) = T` the greater of the two lesser
   * values is `(d(a) + d(b) + T) / 2`, the interval's bound. Each directed pair
   * of each grid interval whose bound passes the limit is read at the
   * interval's middle, on the motion's own pose there, and each half is bounded
   * the same way, until its bound is within the limit, a reading passes the
   * limit, or the middle can no longer be told from an end. A pair whose
   * bounding spheres stay apart over an interval, as their gap, which moves no
   * faster than the travel, shows (half the two ends' gaps less the travel
   * kept above zero), holds no depth there and is not read. The travel is
   * built from the margin's chord travel
   * (`AutoMovieMotionHumanAuditTangleMargin.travel`: a segment's origin's move
   * plus its extent times the chord of its turn), which is its points' path
   * only where each moves along its chord between the two instants. An
   * interval's travel is therefore the chord travel of its two halves, on the
   * motion's own pose at its middle, and a half whose own halves travel more
   * than it by more than the limit is split the same way, the adaptive
   * refinement of an arc's length by its chords (as adaptive quadrature
   * refines an interval whose halves disagree with it). So a segment that
   * leaves and comes back within a grid step, whose two ends a chord shows at
   * rest, is read wherever its half step shows the excursion. This is not a
   * guarantee: a motion that goes out and back within less than the finest
   * half step the refinement reads, and so leaves every chord it reads short,
   * is not bounded by it; only a speed bound on the motion itself would bound
   * that, and the motion carries none.
   * Parameter motion: The motion.
   * Parameter one: One person.
   * Parameter other: The other person.
   * Parameter rate: Grid samples per second.
   * Parameter limit: The depth, metres, whose passing between the grid's
   * instants is read too; the grid's instants alone when absent.
   * Returns: The deepest pair and every pair.
   * When the rate is not positive.
   */
  export function measure(
    motion: IAutoMovieMotionHumanAuditMotion,
    one: IAutoMovieMotionHumanAuditPartner.IPerson,
    other: IAutoMovieMotionHumanAuditPartner.IPerson,
    rate: number = 24,
    limit?: number,
  ): IAutoMovieMotionHumanAuditPartner.IResult {
    const deepest: Map<string, IAutoMovieMotionHumanAuditPartner.IPair> =
      new Map();
    const times: number[] = HumanAuditMotion.grid(0, motion.duration, rate);

    // Each person's placed segments at every instant and each segment's
    // travel to it: a directed pair read at an instant is next read at the
    // first instant its margin does not certify (`advanceGrid`).
    const people: IPerson[] = [one, other].map(
      (person: IAutoMovieMotionHumanAuditPartner.IPerson): IPerson => {
        const model: IAutoMovieMotionHumanAuditTangleModel.IModel =
          person.body.tangle;
        const frames: IAutoMovieMotionHumanColliders.IPlaced[][] = times.map(
          (t: number): IAutoMovieMotionHumanColliders.IPlaced[] =>
            HumanColliders.placed(person.body, motion.bones(person.subject, t)),
        );
        return {
          person,
          model,
          frames,
          travelled: Margin.travel(model, frames),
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
        due: new Int32Array(from!.model.parts.length * to!.model.parts.length),
        recorded: new Float64Array(
          from!.model.parts.length * to!.model.parts.length,
        ).fill(Margin.NANOMETRE),
      }),
    );
    for (let k: number = 0; k < times.length; k++)
      for (const { from, to, due, recorded } of directions) {
        const count: number = to.model.parts.length;
        for (const pair of Margin.entering(
          from.model,
          from.frames[k]!,
          to.model,
          to.frames[k]!,
          {
            due: (index: number): boolean => k >= due[index]!,

            // A pair read here cannot add to its record while both segments
            // travel less than its base plus the depth recorded for it (the
            // nanometre a depth must pass to be recorded at all, before
            // any); a pair whose bounding spheres were apart is not read
            // before the two travel the gap between them.
            heard: (
              index: number,
              base: number,
              apart: boolean,
              depth: number,
            ): void => {
              recorded[index] = Math.max(recorded[index]!, depth);
              const i: number = Math.floor(index / count);
              const j: number = index % count;
              due[index] = AutoMovieEngineSchedule.advanceGrid(
                k,
                times.length - 1,
                apart ? base : base + recorded[index]!,
                (a: number, b: number): number =>
                  from.travelled[b]![i]! -
                  from.travelled[a]![i]! +
                  (to.travelled[b]![j]! - to.travelled[a]![j]!),
              );
            },
          },
        )) {
          keep(from, to, pair.a, pair.b, pair.depth, times[k]!);
        }
      }
    function keep(
      from: IPerson,
      to: IPerson,
      a: AutoMovieHumanoidBone,
      b: AutoMovieHumanoidBone,
      depth: number,
      seconds: number,
    ): void {
      const key: string = `${from.person.subject}|${a}|${b}`;
      const known: IAutoMovieMotionHumanAuditPartner.IPair | undefined =
        deepest.get(key);
      if (known === undefined || depth > known.depth)
        deepest.set(key, {
          subject: from.person.subject,
          part: a,
          other: to.person.subject,
          into: b,
          depth,
          seconds,
        });
    }
    if (limit !== undefined)
      between(motion, people, directions, times, limit, keep);
    const pairs: IAutoMovieMotionHumanAuditPartner.IPair[] = [
      ...deepest.values(),
    ].sort(
      (
        x: IAutoMovieMotionHumanAuditPartner.IPair,
        y: IAutoMovieMotionHumanAuditPartner.IPair,
      ): number => y.depth - x.depth,
    );
    const top: IAutoMovieMotionHumanAuditPartner.IPair | undefined = pairs[0];
    return {
      worst:
        top === undefined
          ? { value: 0, seconds: 0, where: "none" }
          : {
              value: top.depth,
              seconds: top.seconds,
              where: `${top.subject} ${top.part} in ${top.other} ${top.into}`,
            },
      pairs,
    };
  }
}

/*
 * The reading between the grid's instants (`measure` with a limit): each
 * directed pair of each grid interval is bounded by `(d(a) + d(b) + T) / 2`,
 * its travel `T` refined by half steps (`span`), and an interval whose bound
 * passes the limit is halved at the motion's own pose until its bound is
 * within the limit, a reading passes it, or the middle cannot be told from an
 * end. Every depth read is kept.
 */
function between(
  motion: IAutoMovieMotionHumanAuditMotion,
  people: readonly IPerson[],
  directions: readonly IDirection[],
  times: readonly number[],
  limit: number,
  keep: Keep,
): void {
  // The two people's placed segments at an instant inside the grid, placed
  // once per instant.
  const inside: Map<number, IAutoMovieMotionHumanColliders.IPlaced[][]> =
    new Map();
  function at(seconds: number): IAutoMovieMotionHumanColliders.IPlaced[][] {
    const known: IAutoMovieMotionHumanColliders.IPlaced[][] | undefined =
      inside.get(seconds);
    if (known !== undefined) return known;
    const made: IAutoMovieMotionHumanColliders.IPlaced[][] = people.map(
      (p: IPerson): IAutoMovieMotionHumanColliders.IPlaced[] =>
        HumanColliders.placed(
          p.person.body,
          motion.bones(p.person.subject, seconds),
        ),
    );
    inside.set(seconds, made);
    return made;
  }
  // Each person's segments' chord travel between two placements of the two.
  function chords(
    pa: readonly (readonly IAutoMovieMotionHumanColliders.IPlaced[])[],
    pb: readonly (readonly IAutoMovieMotionHumanColliders.IPlaced[])[],
  ): Float64Array[] {
    return people.map(
      (p: IPerson, n: number): Float64Array =>
        Margin.travel(p.model, [pa[n]!, pb[n]!])[1]!,
    );
  }
  // Each person's segments' travel from `a` to `b`, placed at `pa` and
  // `pb`: the chord travel of the interval's two halves, each split again
  // where its halves travel more than it by more than the limit, the
  // adaptive refinement of an arc's length by its chords. An interval's
  // travel depends on its two ends alone, so it is refined once.
  const refined: Map<string, Float64Array[]> = new Map();
  function span(
    a: number,
    b: number,
    pa: IAutoMovieMotionHumanColliders.IPlaced[][],
    pb: IAutoMovieMotionHumanColliders.IPlaced[][],
  ): Float64Array[] {
    const key: string = `${a}|${b}`;
    const known: Float64Array[] | undefined = refined.get(key);
    if (known !== undefined) return known;
    const made: Float64Array[] = refine(a, b, pa, pb);
    refined.set(key, made);
    return made;
  }
  function refine(
    a: number,
    b: number,
    pa: IAutoMovieMotionHumanColliders.IPlaced[][],
    pb: IAutoMovieMotionHumanColliders.IPlaced[][],
  ): Float64Array[] {
    const whole: Float64Array[] = chords(pa, pb);
    const middle: number = (a + b) / 2;
    if (middle <= a || middle >= b) return whole;
    const pm: IAutoMovieMotionHumanColliders.IPlaced[][] = at(middle);
    const left: Float64Array[] = chords(pa, pm);
    const right: Float64Array[] = chords(pm, pb);
    const bent: boolean = whole.some(
      (segments: Float64Array, n: number): boolean =>
        segments.some(
          (chord: number, s: number): boolean =>
            left[n]![s]! + right[n]![s]! - chord > limit,
        ),
    );
    const [first, second]: Float64Array[][] = bent
      ? [span(a, middle, pa, pm), span(middle, b, pm, pb)]
      : [left, right];
    return first!.map(
      (segments: Float64Array, n: number): Float64Array =>
        segments.map((t: number, s: number): number => t + second![n]![s]!),
    );
  }
  // Each grid interval's travel, read once for both directions.
  const spans: Float64Array[][] = [];
  function spanned(k: number): Float64Array[] {
    spans[k] ??= span(
      times[k]!,
      times[k + 1]!,
      [people[0]!.frames[k]!, people[1]!.frames[k]!],
      [people[0]!.frames[k + 1]!, people[1]!.frames[k + 1]!],
    );
    return spans[k]!;
  }
  for (const { from, to } of directions) {
    const f: number = people.indexOf(from);
    const o: number = people.indexOf(to);
    const count: number = to.model.parts.length;
    // The depths of the pairs in `due` at one placement of the two people.
    function read(
      mine: readonly IAutoMovieMotionHumanColliders.IPlaced[],
      theirs: readonly IAutoMovieMotionHumanColliders.IPlaced[],
      due: ReadonlySet<number>,
    ): Map<number, number> {
      const depths: Map<number, number> = new Map();
      Margin.entering(from.model, mine, to.model, theirs, {
        due: (index: number): boolean => due.has(index),
        heard: (
          index: number,
          _base: number,
          _apart: boolean,
          depth: number,
        ): void => {
          depths.set(index, depth);
        },
      });
      return depths;
    }
    // Halve one pair's interval from `a` to `b`, read at depths `da` and
    // `db` on the two people's placements `pa` and `pb`.
    function halve(
      index: number,
      a: number,
      b: number,
      da: number,
      db: number,
      pa: IAutoMovieMotionHumanColliders.IPlaced[][],
      pb: IAutoMovieMotionHumanColliders.IPlaced[][],
    ): void {
      // The halving ends where the middle can no longer be told from an end.
      const middle: number = (a + b) / 2;
      if (middle <= a || middle >= b) return;
      const i: number = Math.floor(index / count);
      const j: number = index % count;
      const pm: IAutoMovieMotionHumanColliders.IPlaced[][] = at(middle);
      const dm: number = read(pm[f]!, pm[o]!, new Set([index])).get(index) ?? 0;
      if (dm > Margin.NANOMETRE)
        keep(from, to, pm[f]![i]!.bone, pm[o]![j]!.bone, dm, middle);
      if (dm > limit) return;
      for (const [x, y, dx, dy, px, py] of [
        [a, middle, da, dm, pa, pm],
        [middle, b, dm, db, pm, pb],
      ] as const) {
        const moved: Float64Array[] = span(x, y, px, py);
        const travel: number = moved[f]![i]! + moved[o]![j]!;
        if (
          (gap(px, i, j) + gap(py, i, j) - travel) / 2 < 0 &&
          (dx + dy + travel) / 2 > limit
        )
          halve(index, x, y, dx, dy, px, py);
      }
    }
    // The gap between two segments' bounding spheres on a placement of the
    // two people: it moves no faster than their travel.
    function gap(
      placed: readonly (readonly IAutoMovieMotionHumanColliders.IPlaced[])[],
      i: number,
      j: number,
    ): number {
      return (
        AutoMovieEngineVector3.distance(
          TangleModel.centre(placed[f]![i]!, from.model.parts[i]!),
          TangleModel.centre(placed[o]![j]!, to.model.parts[j]!),
        ) -
        from.model.parts[i]!.radius -
        to.model.parts[j]!.radius
      );
    }
    for (let k: number = 0; k + 1 < times.length; k++) {
      const pa: IAutoMovieMotionHumanColliders.IPlaced[][] = [
        people[0]!.frames[k]!,
        people[1]!.frames[k]!,
      ];
      const pb: IAutoMovieMotionHumanColliders.IPlaced[][] = [
        people[0]!.frames[k + 1]!,
        people[1]!.frames[k + 1]!,
      ];
      // The pairs whose bounding spheres may meet over the interval: their
      // gap moves no faster than the two segments' travel, so it stays
      // above half the two ends' gaps less the travel.
      const near: Map<number, number> = new Map();
      const moved: Float64Array[] = spanned(k);
      for (let i: number = 0; i < from.model.parts.length; i++)
        for (let j: number = 0; j < count; j++) {
          const travel: number = moved[f]![i]! + moved[o]![j]!;
          if ((gap(pa, i, j) + gap(pb, i, j) - travel) / 2 < 0)
            near.set(i * count + j, travel);
        }
      if (near.size === 0) continue;
      const due: ReadonlySet<number> = new Set(near.keys());
      const da: Map<number, number> = read(pa[f]!, pa[o]!, due);
      const db: Map<number, number> = read(pb[f]!, pb[o]!, due);
      for (const [index, travel] of near) {
        const a: number = da.get(index) ?? 0;
        const b: number = db.get(index) ?? 0;
        if ((a + b + travel) / 2 > limit)
          halve(index, times[k]!, times[k + 1]!, a, b, pa, pb);
      }
    }
  }
}

/*
 * How a reading between the grid's instants keeps a depth it read: the
 * directed pair, its depth and its second.
 */
type Keep = (
  from: IPerson,
  to: IPerson,
  a: AutoMovieHumanoidBone,
  b: AutoMovieHumanoidBone,
  depth: number,
  seconds: number,
) => void;

/*
 * One person as the walk reads them: their model, their placed segments at
 * every grid instant and each segment's travel to it.
 */
interface IPerson {
  person: IAutoMovieMotionHumanAuditPartner.IPerson;
  model: IAutoMovieMotionHumanAuditTangleModel.IModel;
  frames: IAutoMovieMotionHumanColliders.IPlaced[][];
  travelled: Float64Array[];
}

/*
 * One direction of the reading, the first person's probes in the second's
 * segments, with each directed pair's next due instant and its record (the
 * greatest depth it read, or the nanometre a first record must pass) by its
 * index.
 */
interface IDirection {
  from: IPerson;
  to: IPerson;
  due: Int32Array;
  recorded: Float64Array;
}
