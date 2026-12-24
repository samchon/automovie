import type {
  IAutoMovieAffordanceCoupling,
  IAutoMovieAffordanceJoint,
  IAutoMovieAffordanceTravelRange,
  IAutoMovieModelCoupling,
  IAutoMovieModelCouplingLoop,
  IAutoMovieModelCouplingPassing,
  IAutoMovieModelCouplingPickup,
  IAutoMovieModelCouplingStroke,
  IAutoMovieVector3,
} from "@automovie/interface";

import { JOINT_TRAITS } from "../affordance-admission/JOINT_TRAITS";
import { affordanceTravelRange } from "../affordance-admission/affordanceTravelRange";
import type { ILineStop } from "../model-lines/ILineStop";
import { tautLine } from "../model-lines/tautLine";
import { axis } from "../rigid-transforms/transform";
import { rotateVector } from "../rotation/quaternion";
import { distance, dot, length, normalize, subtract } from "../vectors/vector3";
import type { ILineDrive } from "./ILineDrive";
import { closureRows } from "./closureRows";
import type { IClosure } from "./closureRows";
import { lineTransmission } from "./lineTransmission";
import type { IMechanismMove } from "./mechanismMoves";
import { mechanismMoves } from "./mechanismMoves";
import type { placeModel } from "./placeModel";
import { restsDead } from "./restsDead";

/**
 * Measure where a follower stands over the range of its leader, or the leader over the follower's.
 * What a mechanism cannot reach of a range is told, and the rows are as far as it goes.
 */
export function mechanismRows(
  spec: Exclude<IAutoMovieModelCoupling,
    IAutoMovieAffordanceCoupling | IAutoMovieModelCouplingStroke | IAutoMovieModelCouplingPickup>,
  leader: IAutoMovieAffordanceJoint, follower: IAutoMovieAffordanceJoint, layout: ReturnType<typeof placeModel>,
  owners: ReadonlyMap<string, string>, carrier: (joint: string) => string | null | undefined,
  drives: Map<string, ILineDrive>, tell: (reason: string) => void,
): IAutoMovieAffordanceCoupling.IPoint[] {
  const { anchor } = layout;
  const moved = mechanismMoves(leader, follower, owners, carrier);
  if (spec.type === "loop") return loop(spec);
  if (spec.type === "passing") return passing(spec);
  const line = layout.input.lines.find((x) => x.id === spec.line);
  // The table may miss the line's length by half of what it measures across.
  const reach = line?.section ? line.section.thickness / 2 : line?.radius;
  if (!line || reach === undefined || reach <= 0)
    throw new RangeError(`Missing line or thickness of ${spec.line}`);
  if (leader.travel === undefined)
    throw new RangeError(`${leader.id} draws ${spec.line} and must state its range`);
  if (line.from.overhang || line.to.overhang)
    throw new RangeError(`Line ${line.id} hangs over an end, so it does not keep its length between them`);
  const stops = [
    { at: line.from, round: undefined },
    ...(line.through ?? []),
    { at: line.to, round: undefined },
  ].map(({ at, round }) => {
    const way = (direction: IAutoMovieVector3): IAutoMovieVector3 =>
      at.axes === "model"
        ? normalize(direction)
        : rotateVector(anchor({ part: at.part }).rotation, normalize(direction));
    return {
      move: moved(at.part),
      at: anchor(at).translation,
      round: round && {
        radius: round.radius,
        axis: round.axis ? way(round.axis) : null,
        side: round.side ? way(round.side) : null,
      },
    };
  });
  meet(`Line ${line.id}`, stops.map(({ move }) => move));
  const [first, last] = [stops[0]!, stops.at(-1)!];
  const [tip, nock] = first.move.follows ? [first, last] : [last, first];
  // A limb that turns while its string is drawn straight has an exact answer.
  if (stops.length === 2 && JOINT_TRAITS[follower.kind].turns && !JOINT_TRAITS[leader.kind].turns &&
    !leader.reverse && !tip.move.leads && !nock.move.follows) {
    const pivot = follower.frame.translation;
    const { rows, drive } = lineTransmission(
      rotateVector(follower.frame.rotation, JOINT_TRAITS[follower.kind].way),
      subtract(tip.at, pivot),
      subtract(nock.at, pivot),
      rotateVector(leader.frame.rotation, JOINT_TRAITS[leader.kind].way),
      leader.travel,
      reach,
      line.length,
    );
    // The reversible table must remain its own inverse in both directions.
    if (!spec.reversible) drives.set(follower.id, drive);
    return rows;
  }
  const drawn = (...travels: [number, number]): number => tautLine(stops.map(({ move, at, round }): ILineStop => {
    const place: IAutoMovieVector3 = move.place(at, ...travels);
    return round
      ? { type: "round", at: place, radius: round.radius,
        axis: round.axis && move.along(round.axis, ...travels),
        side: round.side && move.along(round.side, ...travels) }
      : { type: "point", at: place };
  })).length;
  const rest: number = drawn(0, 0);
  const slack: number = reach - Math.abs((line.length ?? rest) - rest);
  if (!(rest > 0) || !(slack > 0))
    throw new RangeError("A line that drives a joint must be tight at rest");
  return follow((lead, follow) => drawn(lead, follow) - rest, slack, LINE_ROUNDING * rest);

  function loop({ point, against, along, within, id }: IAutoMovieModelCouplingLoop): IAutoMovieAffordanceCoupling.IPoint[] {
    const [near, far] = [point, against].map((at) => ({ move: moved(at.part), at: anchor(at).translation }));
    if (!near!.move.follows)
      throw new RangeError(`${follower.id} must move the point that it keeps from ${id}`);
    meet(`The loop of ${follower.id} and ${id}`, [near!.move, far!.move]);
    const way: IAutoMovieVector3 | null = along ? normalize(along) : null;
    const span = (...travels: [number, number]): number => {
      const [a, b] = [near!, far!].map(({ move, at }) => move.place(at, ...travels));
      return way ? dot(way, subtract(a!, b!)) : distance(a!, b!);
    };
    const rest: number = span(0, 0);
    if (way ? !length(way) : !rest)
      throw new RangeError(way
        ? "A direction along which two points keep their distance needs a length"
        : `The points that close the loop of ${follower.id} and ${id} rest at one place, so nothing turns about them`);
    // A row is as exact as the places of both points, which lie as far off as the joints' arms reach.
    const size: number = Math.max(...[near!, far!].flatMap(({ at }) =>
      [leader, follower].map(({ frame }) => distance(at, frame.translation))), Math.abs(rest));
    return follow((lead, follow) => span(lead, follow) - rest, within ?? WITHIN,
      ROUNDING * size);
  }

  function passing({ point, plane, over, id }: IAutoMovieModelCouplingPassing): IAutoMovieAffordanceCoupling.IPoint[] {
    const { turns, way } = JOINT_TRAITS[leader.kind];
    if (turns) throw new RangeError(`A sliding leader is required at ${id}`);
    if (!moved(point.part).leads)
      throw new RangeError("The passing point must ride the slider");
    const crossed = anchor(plane);
    const normal = axis(crossed, "y");
    const start = dot(normal, subtract(crossed.translation, anchor(point).translation)) /
      dot(normal, rotateVector(leader.frame.rotation, way));
    const end = leader.travel;
    const full = follower.travel;
    if (over <= 0 || !end || !full || full <= 0 || start < 0 || start >= end ||
      leader.reverse || follower.reverse) throw new RangeError("A passing drive must cross the plane within its stroke");
    const finish = Math.min(end, start + over);
    const rows = [{ leader: 0, follower: 0 }];
    if (start > 0) rows.push({ leader: start, follower: 0 });
    rows.push({ leader: finish, follower: full });
    if (finish < end) rows.push({ leader: end, follower: full });
    return rows;
  }

  /** Follow one of the two joints over the range of the other one, and give the rows by the leader. */
  function follow(
    miss: (leader: number, follower: number) => number, within: number, met: number,
  ): IAutoMovieAffordanceCoupling.IPoint[] {
    // Several ribs lead one runner. The first one gives it a range, and it leads none of them at its dead centre.
    const leads: boolean = leader.travel !== undefined &&
      (follower.travel === undefined || !restsDead({ miss, met, probe: PROBE }));
    const [driver, followed] = leads ? [leader, follower] : [follower, leader];
    const { minimum, maximum }: IAutoMovieAffordanceTravelRange.IResult = affordanceTravelRange(driver);
    if (driver.travel === undefined || minimum === null || maximum === null)
      throw new RangeError(`${leader.id} or ${follower.id} must state its range`);
    const turns: boolean = JOINT_TRAITS[followed.kind].turns;
    const { rows, stops }: IClosure.IResult = closureRows({
      miss: leads ? miss : (lead, follow) => miss(follow, lead),
      ends: [minimum, maximum],
      within,
      met,
      most: turns ? TURN * (180 / Math.PI) : Infinity,
      probe: PROBE,
    });
    const dead = (at: number): string =>
      `${driver.id} cannot lead ${followed.id} beyond ${at}, where the two stand at a dead centre or out of reach`;
    if (rows.length < 2) throw new RangeError(dead(0));
    for (const at of stops) tell(dead(at));
    const stated: IAutoMovieAffordanceTravelRange.IResult = affordanceTravelRange(followed);
    const points = rows.map(([a, b], i) => {
      // An end that the followed joint has already is met where it closes the loop as well as the end found here.
      const stop: number | undefined = (i === 0 || i === rows.length - 1) && followed.travel !== undefined
        ? [stated.minimum, stated.maximum].find((end): end is number =>
            end !== null && Math.abs(leads ? miss(a, end) : miss(end, a)) <= 2 * met)
        : undefined;
      const at: number = a && stop !== undefined ? stop : b;
      return leads ? { leader: a, follower: at } : { leader: at, follower: a };
    });
    if (leads) {
      // Beyond a dead centre the follower stands where the leader left it.
      if (points[0]!.leader > minimum) points.unshift({ ...points[0]!, leader: minimum });
      if (points.at(-1)!.leader < maximum) points.push({ ...points.at(-1)!, leader: maximum });
      return points;
    }
    // Where the leader turns back, one place of it would be two of its follower.
    const rest: number = rows.findIndex(([at]) => at === 0);
    const sense: number = Math.sign((points[rest + 1] ?? points[rest]!).leader - points[points[rest + 1] ? rest : rest - 1]!.leader);
    const rises = (i: number): boolean => sense * (points[i]!.leader - points[i - 1]!.leader) > 0;
    let [from, to] = [rest, rest];
    while (from > 0 && rises(from)) --from;
    while (to < points.length - 1 && rises(to + 1)) ++to;
    const kept: IAutoMovieAffordanceCoupling.IPoint[] = points.slice(from, to + 1);
    for (const at of [...(from > 0 ? [kept[0]!] : []), ...(to < points.length - 1 ? [kept.at(-1)!] : [])])
      tell(`${leader.id} turns back at ${at.leader}, so it leads ${follower.id} no farther than ${at.follower}, and ${follower.id} must lead`);
    return sense < 0 ? kept.reverse() : kept;
  }

  /** Check that both joints move what a mechanism joins, and no other joint moves a part of it alone. */
  function meet(what: string, moves: readonly IMechanismMove[]): void {
    if (!moves.some(({ leads }) => leads) || !moves.some(({ follows }) => follows))
      throw new RangeError(`${what} must hold or pass what ${leader.id} and ${follower.id} carry`);
    const apart: IMechanismMove | undefined = moves.find(({ others }) => others !== moves[0]!.others);
    if (apart)
      throw new RangeError(`${what} changes with another joint, since ${apart.others || moves[0]!.others} moves a part of it alone`);
  }
}

/** How far a loop may be open between two rows, metres. A hundredth of a millimetre is no part's visible play. */
const WITHIN: number = 1e-5;

/** The share of the size of a loop that counts as rounding: a few thousand roundings of its places. */
const ROUNDING: number = 1e-12;

/** The same for a line, whose length settles over the bodies it passes. */
const LINE_ROUNDING: number = 1e-10;

/** The farthest that a followed joint turns between two rows, radians, so that it cannot reach the other side of a loop. */
const TURN: number = 0.1;

/** Metres or degrees over which the change of a distance is read. */
const PROBE: number = 1e-5;
