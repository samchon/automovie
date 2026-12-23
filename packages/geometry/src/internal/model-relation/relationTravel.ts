import type { IAutoMovieAffordanceCoupling, IAutoMovieModelReader } from "@automovie/interface";

import { prepareInterpolateCoupling } from "../articulated-rig/prepareInterpolateCoupling";
import { FILM_REFINEMENT } from "../film-tolerance/FILM_REFINEMENT";
import type { IModelRecord } from "../model-runtime/IModelRecord";
import type { IRelationMiss } from "./IRelationMiss";
import type { IRelationThing } from "./IRelationThing";
import type { IRelationWorst } from "./IRelationWorst";
import { relationSpeeds } from "./relationSpeeds";

type Span = readonly [low: number, high: number];

/** Poses read before the travel is refused as one without an answer. */
const READS: number = 20_000;

/** Share of a range that a golden section keeps. */
const GOLDEN: number = (Math.sqrt(5) - 1) / 2;

/**
 * Golden sections along one coordinate at a peak. They narrow its two millimetres
 * to a ten-thousandth, where a smooth peak is flat to a nanometre.
 */
const SECTIONS: number = 20;

/** Times each coordinate is searched in turn at a peak. */
const ROUNDS: number = 4;

/**
 * Find where a distance between two things misses the most over the whole travel
 * of the joints between them.
 *
 * What is missing changes by no more than the things move. So the pose in the
 * middle of a range answers for all of it, unless what is missing there and the
 * farthest move from there together pass what is known. Such a range is halved,
 * until nothing in it moves farther than the millimetre within which a round side
 * is drawn. The highest reading is then followed to its peak, so that a refusal
 * names the most that is missing there and not a reading beside it.
 *
 * @param joints The joints that move the two, each with its leader.
 * @param known The worst of the poses read before.
 * @param near Metres within which nothing is missing.
 * @reference `validateConfiguration` of
 *   `humanoid-path-planner/hpp-core@bc815168ed` (BSD-2-Clause),
 *   `src/continuous-validation/body-pair-collision.cc:45-99`, over one path; here
 *   over every combination of the coordinates.
 */
export function relationTravel(
  record: IModelRecord, joints: ReadonlyMap<string, string>, things: readonly IRelationThing[],
  state: (at: IAutoMovieModelReader.IState) => IAutoMovieModelReader.IState,
  measure: (full: IAutoMovieModelReader.IState) => IRelationMiss, known: IRelationWorst, near: number,
): IRelationWorst {
  const speeds: readonly ReadonlyMap<string, readonly number[]>[] = things.map((thing) => relationSpeeds(record, thing));
  const couplings: Map<string, { readonly edge: IAutoMovieAffordanceCoupling; readonly at: (x: number) => number }> = new Map();
  for (const { id, follows } of record.model.affordances) if (follows) couplings.set(id, {
    edge: follows,
    at: follows.type === "ratio" ? (x: number): number => x * follows.ratio
      : prepareInterpolateCoupling(follows.table.map((point) => point.leader), follows.table.map((point) => point.follower)),
  });
  const leaders: readonly string[] = [...new Set(joints.values())];
  const slots: readonly { readonly id: string; readonly axis: number; readonly span: Span }[] = leaders.flatMap((id) =>
    record.joints.find((joint) => joint.id === id)!.axes.map(({ range }, axis) => ({ id, axis, span: range ?? turn(id) })));
  let worst: IRelationWorst = known;
  const boxes: (readonly Span[])[] = slots.length ? [slots.map(({ span }) => span)] : [];
  for (let read: number = 0; boxes.length; ++read) {
    // A place found to miss already refuses the model, so only a worse one is sought.
    const refused: boolean = worst.miss.missing > near;
    if (read === READS && refused) break;
    if (read === READS)
      throw new RangeError(`${things.map(({ name }) => name).join(" and ")} graze over so much of their travel that no reading ends it; ask for less distance, or for its ends alone`);
    const box: readonly Span[] = boxes.pop()!;
    const { full, missing } = look(box.map(([low, high]) => (low + high) / 2));
    const moves: readonly number[] = reaches(box, full);
    const farthest: number = moves.reduce((sum, move) => sum + move, 0);
    if (farthest <= FILM_REFINEMENT || missing + farthest <= (refused ? worst.miss.missing + FILM_REFINEMENT : near)) continue;
    const widest: number = moves.indexOf(Math.max(...moves));
    const [low, high] = box[widest]!;
    const middle: number = (low + high) / 2;
    for (const half of [[low, middle], [middle, high]] as const) boxes.push(box.map((span, i) => i === widest ? half : span));
  }
  climb();
  return worst;

  /** Read one pose and keep it where it misses the most so far. */
  function look(place: readonly number[]): { readonly full: IAutoMovieModelReader.IState; readonly missing: number } {
    const at: IAutoMovieModelReader.IState = Object.fromEntries(leaders.map((id) =>
      [id, slots.flatMap((slot, i) => slot.id === id ? [place[i]!] : [])]));
    const full: IAutoMovieModelReader.IState = state(at);
    const miss: IRelationMiss = measure(full);
    if (miss.missing > worst.miss.missing) worst = { miss, at };
    return { full, missing: miss.missing };
  }

  /** How far each leading coordinate can move the two from a pose within a box. */
  function reaches(box: readonly Span[], full: IAutoMovieModelReader.IState): readonly number[] {
    const moves: number[] = slots.map(() => 0);
    for (const [id, leader] of joints)
      for (const [axis, [low, high]] of spans(id, box).entries()) {
        const x: number = full[id]![axis]!;
        const speed: number = speeds.reduce((sum, row) => sum + (row.get(id)?.[axis] ?? 0), 0);
        moves[slots.findIndex((slot) => slot.id === leader && slot.axis === axis)]! += speed * Math.max(high - x, x - low);
      }
    return moves;
  }

  /** Follow the highest reading to its peak, one coordinate after another. */
  function climb(): void {
    const start: readonly number[] = slots.map(({ id, axis }) => worst.at[id]![axis]!);
    const whole: readonly number[] = reaches(slots.map(({ span }) => span), state(worst.at));
    const place: number[] = [...start];
    for (let round: number = 0; round < ROUNDS; ++round)
      for (const [i, { span: [least, most] }] of slots.entries()) {
        const width: number = (most - least) * FILM_REFINEMENT / Math.max(whole[i]!, FILM_REFINEMENT);
        let low: number = Math.max(least, place[i]! - width);
        let high: number = Math.min(most, place[i]! + width);
        const rise = (x: number): number => look(place.map((value, k) => k === i ? x : value)).missing;
        let left: number = high - GOLDEN * (high - low), right: number = low + GOLDEN * (high - low);
        let before: number = rise(left), after: number = rise(right);
        for (let step: number = 0; step < SECTIONS; ++step) {
          if (before > after) {
            [high, right, after] = [right, left, before];
            before = rise(left = high - GOLDEN * (high - low));
          } else {
            [low, left, before] = [left, right, after];
            after = rise(right = low + GOLDEN * (high - low));
          }
        }
        const { id, axis } = slots[i]!;
        place[i] = worst.at[id]![axis]!;
      }
  }

  /** The coordinates a joint can take while its leader stays in a box. */
  function spans(id: string, box: readonly Span[]): readonly Span[] {
    const coupling = couplings.get(id);
    if (!coupling) return box.filter((_, i) => slots[i]!.id === id);
    const { edge, at } = coupling;
    const [low, high] = spans(edge.id, box)[0]!;
    // A table runs straight from point to point, so its turning points are among them.
    const ends: readonly number[] = [low, high, ...(edge.type === "table"
      ? edge.table.filter(({ leader }) => leader > low && leader < high).map(({ leader }) => leader) : [])].map(at);
    return [[Math.min(...ends), Math.max(...ends)]];
  }

  /** One turn of a joint without an end, after which all that it moves is back. */
  function turn(id: string): Span {
    for (const [follower, leader] of joints)
      if (leader === id && !Number.isInteger(ratio(follower)))
        throw new RangeError(`${follower} is not back after a turn of ${id}, which has no end, so no whole travel can be read`);
    return [0, 360];
  }

  function ratio(id: string): number {
    const coupling = couplings.get(id);
    return coupling ? ratio(coupling.edge.id) * (coupling.edge.ratio ?? NaN) : 1;
  }
}
