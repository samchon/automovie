import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanManoeuvre,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanCrowd } from "./HumanCrowd";
import { HumanFormation } from "./HumanFormation";

/*
 * Refuse a manoeuvre whose ways cross: each member read on its way at its
 * travel's speed from its delay, every 1/24 s, against every other.
 */
export function manoeuvreCrossings(
  ensemble: manoeuvreCrossings.IEnsemble,
  parts: readonly IAutoMovieMotionHumanManoeuvre.IPart[],
  speeds: readonly number[],
  at: number,
): void {
  const members: readonly manoeuvreCrossings.IMember[] = ensemble.members;
  // One record per part, in the parts' order: its member, the place it stands
  // at the word and ends on, and where it is at a time after the word.
  const walkers: IWalker[] = parts.map(
    (part: IAutoMovieMotionHumanManoeuvre.IPart, i: number): IWalker =>
      prepareWalker(part, members[i]!, speeds[i]!, at),
  );
  const end: number = Math.max(
    0,
    ...walkers.map((walker: IWalker): number => walker.end),
  );
  const n: number = walkers.length;
  const floor: number[][] = [];
  for (let i: number = 0; i < n; ++i) {
    floor.push([]);
    for (let j: number = 0; j < n; ++j) {
      const a0: IAutoMovieVector3 = walkers[i]!.first;
      const b0: IAutoMovieVector3 = walkers[j]!.first;
      const a1: IAutoMovieVector3 = walkers[i]!.last;
      const b1: IAutoMovieVector3 = walkers[j]!.last;
      floor[i]!.push(
        Math.min(
          HumanCrowd.half(walkers[i]!.member) +
            HumanCrowd.half(walkers[j]!.member),
          Math.hypot(a0.x - b0.x, a0.z - b0.z),
          Math.hypot(a1.x - b1.x, a1.z - b1.z),
        ),
      );
    }
  }
  for (let t: number = 0; t <= end + 1e-9; t += HumanCrowd.STEP) {
    const points: IAutoMovieVector3[] = walkers.map(
      (walker: IWalker): IAutoMovieVector3 => walker.where(t),
    );
    for (let i: number = 0; i < n; ++i)
      for (let j: number = i + 1; j < n; ++j) {
        const d: number = Math.hypot(
          points[i]!.x - points[j]!.x,
          points[i]!.z - points[j]!.z,
        );
        if (d < floor[i]![j]! - 1e-3)
          throw new AutoMovieMotionHumanRefusal({
            kind: "participant",
            performer: walkers[i]!.member.subject,
            axis: `${ensemble.input.id}.manoeuvre`,
            value: walkers[j]!.member.subject,
            reason: `${walkers[i]!.member.subject} and ${walkers[j]!.member.subject} come ${d.toFixed(3)} m apart ${t.toFixed(3)} s after the word, closer than ${floor[i]![j]!.toFixed(3)} m: their ways cross`,
            fix: "step off in another order, or let the crowd's steering take the crossing (path: steered)",
          });
      }
  }
}

/*
 * Prepare a part's way: where it is at a time after the word. A part with a
 * station is read on the station's formation; otherwise it walks its corners at
 * its speed from its delay, its arc lengths and the span of each stretch laid
 * once.
 * Parameter part: The part.
 * Parameter member: The part's member.
 * Parameter speed: The travel's speed, metres per second.
 * Parameter at: The word's film second.
 * Returns: The part's walker.
 */
function prepareWalker(
  part: IAutoMovieMotionHumanManoeuvre.IPart,
  member: manoeuvreCrossings.IMember,
  speed: number,
  at: number,
): IWalker {
  const last: IAutoMovieVector3 = part.via[part.via.length - 1]!;
  if (part.station !== undefined) {
    const prepared: HumanFormation.IPrepared = HumanFormation.prepare(
      part.station.formation,
    );
    const slot: ReturnType<HumanFormation.IPrepared["slot"]> = prepared.slot(
      part.station.slot,
    );
    const where = (t: number): IAutoMovieVector3 => slot(at + t).at;
    return {
      member,
      where,
      first: where(0),
      last,
      end: (prepared.end ?? at) - at,
    };
  }
  const arcs: number[] = [0];
  for (let k: number = 1; k < part.via.length; ++k)
    arcs.push(
      arcs[k - 1]! +
        Math.hypot(
          part.via[k]!.x - part.via[k - 1]!.x,
          part.via[k]!.z - part.via[k - 1]!.z,
        ),
    );
  const stretches: IStretch[] = [];
  for (let k: number = 0; k + 1 < part.via.length; ++k)
    stretches.push({
      start: arcs[k]!,
      span: arcs[k + 1]! - arcs[k]!,
      from: part.via[k]!,
      dx: part.via[k + 1]!.x - part.via[k]!.x,
      dz: part.via[k + 1]!.z - part.via[k]!.z,
    });
  const reached: ReturnType<
    typeof AutoMovieEngineKeyframeSearch.prepareFirstAfter
  > = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
    arcs.length,
    (index: number): number => arcs[index]!,
  );
  const where = (t: number): IAutoMovieVector3 => {
    if (part.via.length === 1) return part.via[0]!;
    const s: number = Math.max(0, (t - part.delay) * speed);
    // The last stretch that has started at the arc distance, so a corner
    // belongs to the stretch it opens; the last stretch for any beyond it.
    const stretch: IStretch =
      stretches[
        Math.min(stretches.length - 1, Math.max(0, reached(s) - 1))
      ]!;
    const u: number =
      stretch.span < 1e-12
        ? 1
        : Math.min(1, (s - stretch.start) / stretch.span);
    return {
      x: stretch.from.x + stretch.dx * u,
      y: 0,
      z: stretch.from.z + stretch.dz * u,
    };
  };
  return {
    member,
    where,
    first: where(0),
    last,
    end: part.delay + arcs[arcs.length - 1]! / speed,
  };
}

/*
 * A part's way: its member, where it is at a time after the word, the places
 * it starts and ends on, and the time after the word it ends at.
 */
interface IWalker {
  member: manoeuvreCrossings.IMember;
  where: (t: number) => IAutoMovieVector3;
  first: IAutoMovieVector3;
  last: IAutoMovieVector3;
  end: number;
}

/*
 * One straight stretch of a part's way between two corners.
 */
interface IStretch {
  start: number;
  span: number;
  from: IAutoMovieVector3;
  dx: number;
  dz: number;
}

/*
 * Companion types of manoeuvreCrossings.
 */
export namespace manoeuvreCrossings {
  /*
   * What the check reads of a member: its name and its shoulders' breadth.
   */
  export interface IMember
    extends
      Pick<IAutoMovieMotionHumanEnsemble.IMember, "subject">,
      HumanCrowd.IHalfMember {}

  /*
   * What the check reads of the ensemble: its id and its members.
   */
  export interface IEnsemble {
    /*
     * The ensemble's input, for its id.
     */
    input: Pick<IAutoMovieMotionHumanEnsemble.IEnsemble["input"], "id">;

    /*
     * The members, by index.
     */
    members: readonly IMember[];
  }
}
