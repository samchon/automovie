import {
  type AutoMovieGeometryBodySolveOperations as Solve,
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMoviePerformanceReader as Reader, IAutoMovieRigidTransform as Frame } from "@automovie/interface";

import { askBody } from "./askBody";
import type { BodyChoices } from "./BodyChoices";
import { gatherBodyShares } from "./gatherBodyShares";
import type { IBodyActor } from "./IBodyActor";
import type { IBodyDemand } from "./IBodyDemand";
import type { IBodyHold } from "./IBodyHold";
import type { IBodyMember } from "./IBodyMember";
import type { IBodyMover } from "./IBodyMover";
import type { IBodySolution } from "./IBodySolution";
import type { IBodyTether } from "./IBodyTether";
import { placeBodyHold } from "./placeBodyHold";
import type { prepareBodyCarriers } from "./prepareBodyCarriers";
import { readBodyShares } from "./readBodyShares";

/**
 * Prepare the reading of what a solve found. Nothing is searched for here, and
 * nothing of the search is kept: a reader holds the bodies, what their laws ask
 * and the solution.
 *
 * @param props.end The end of the motion, whose own pose is its left limit.
 * @param props.solution What was found, null where the references keep every limit.
 * @returns For each member the pose that it shows, or null where it shows its reference.
 */
export function showBodies(props: {
  readonly members: readonly IBodyMember[];
  readonly end: number;
  readonly actors: readonly IBodyActor[];
  readonly ties: readonly IBodyTether[];
  readonly carriers: ReturnType<typeof prepareBodyCarriers>;
  readonly solution: IBodySolution | null;
}): (IBodyMover | null)[] {
  const { members, end, actors, ties, carriers, solution } = props;
  const choices: BodyChoices = solution?.choices ?? new Map();
  const poses: readonly Solve.IArticulatedPose[] = actors.map(({ tools }) => tools.body.open());
  const changes: readonly Float64Array[] = actors.map(({ tools }) => new Float64Array(tools.body.count));
  const rates: readonly Float64Array[] = actors.map(({ tools }) => new Float64Array(tools.body.count));
  return members.map((member) => {
    const a: number = actors.findIndex((actor) => actor.member === member);
    if (a < 0 || (!solution && !member.added)) return null;
    const { move } = actors[a]!;
    return (subject: Reader.ISubject, instant: Reader.IInstant): IBodyMover.IShown => {
      const demand: IBodyDemand | null = askBody(actors[a]!, subject, instant);
      if (!demand) return { subject, missed: [] };
      if (solution) gatherBodyShares(readBodyShares(solution.pieces, instant.filmSecond, isLeft(instant)),
        solution.controls, changes, rates);
      const { subject: shown, missed } = move(subject, demand, taken(a, demand, instant), changes[a]!, rates[a]!);
      return { subject: shown, missed: [...missed, ...stretched(a, demand, instant)] };
    };
  });

  function isLeft({ filmSecond, side }: Reader.IInstant): boolean {
    return side === "left" || (side === undefined && filmSecond === end);
  }
  /** The frames to which the solve took the holds that give or that a body carries. */
  function taken(a: number, demand: IBodyDemand, instant: Reader.IInstant): ReadonlyMap<IBodyHold, Frame> {
    const frames = new Map<IBodyHold, Frame>();
    if (!demand.holds.some(({ attitude, terms: { free, on } }) => (attitude && free.length) || on)) return frames;
    const names: ReadonlySet<string | undefined> = new Set(demand.holds.map(({ terms }) => terms.on?.performer));
    const demands = actors.map((actor, b) => b === a ? demand
      : names.has(actor.member.id) ? askBody(actor, actor.member.read(instant), instant) : null);
    for (const [b, item] of demands.entries()) if (item) poses[b]!.refer(item.stated.root, item.stated.joints);
    const carried = carriers(demands, poses)[a]!;
    for (const [b, item] of demands.entries()) if (item) {
      poses[b]!.refer(item.root, item.joints);
      poses[b]!.move(changes[b]!, 0);
    }
    for (const [i, hold] of demand.holds.entries())
      if ((hold.attitude && hold.terms.free.length) || carried[i])
        frames.set(hold, placeBodyHold(hold, carried[i]!, choices).frame);
    return frames;
  }
  /** The ties from an actor that the poses shown stretch beyond their length. */
  function stretched(a: number, demand: IBodyDemand, instant: Reader.IInstant): IBodyMover.IMiss[] {
    const { filmSecond: time } = instant;
    const left: boolean = isLeft(instant);
    return ties.flatMap(({ from, to, length, start: since, end: until, ends: [own, b] }) => {
      if (own !== a || !(left ? since < time && time <= until : since <= time && time < until)) return [];
      const other: IBodyDemand | null = b === a ? demand : askBody(actors[b]!, actors[b]!.member.read(instant), instant);
      if (!other) return [];
      for (const [actor, { root, joints }] of [[a, demand], [b, other]] as const) {
        poses[actor]!.refer(root, joints);
        poses[actor]!.move(changes[actor]!, 0);
      }
      const metres: number = V.distance(poses[a]!.point(from.bone, from.local), poses[b]!.point(to.bone, to.local)) - length;
      return metres > Film.FILM_REFINEMENT ? [{ bone: from.bone, metres, degrees: 0 }] : [];
    });
  }
}
