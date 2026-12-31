import type {
  IAutoMovieModelCouplingLine,
  IAutoMovieModelCouplingLinkage,
  IAutoMovieModelCouplingPassing,
  IAutoMovieModelPlaceJoint,
  IAutoMovieModelTravelRange,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { affordanceTravelRange } from "../affordance-admission/affordanceTravelRange";
import { jointTraits } from "../affordance-admission/jointTraits";
import type { IJointLaw } from "../articulated-rig/IJointLaw";
import { acosBinary64 } from "../binary64/binary64Operations/acosBinary64";
import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ILineStop } from "../model-lines/ILineStop";
import { tautLine } from "../model-lines/tautLine";
import { axis } from "../rigid-transforms/transform";
import { rotateVector } from "../rotation/quaternion";
import { add, cross, distance, dot, length, normalize, scale, subtract } from "../vectors/vector3";
import type { IClosure } from "./IClosure";
import type { ILineDrive } from "./ILineDrive";
import type { ILineStanding } from "./ILineStanding";
import type { IMechanismMove } from "./IMechanismMove";
import { bowOf } from "./bowOf";
import { closureOpening } from "./closureOpening";
import { closureRows } from "./closureRows";
import { distanceBow } from "./distanceBow";
import { lineBow } from "./lineBow";
import { lineTransmission } from "./lineTransmission";
import { mechanismMoves } from "./mechanismMoves";
import { mirrorAxis } from "./mirrorAxis";
import { mirrorFrame } from "./mirrorFrame";
import type { placeModel } from "./placeModel";
import { restsDead } from "./restsDead";

/**
 * Measure where a follower stands over the range of its leader, or the leader over the follower's.
 * What a mechanism cannot reach of a range is told, and the rows are as far as it goes. Where a
 * line may jump on a round body between two rows, a warning tells it.
 */
export function mechanismRows(
  spec: IAutoMovieModelCouplingLine | IAutoMovieModelCouplingLinkage | IAutoMovieModelCouplingPassing,
  leader: IAutoMovieModelPlaceJoint, follower: IAutoMovieModelPlaceJoint, layout: ILayout,
  owners: ReadonlyMap<string, string>, carrier: (
    joint: string,
  ) => string | null | undefined,
  drives: Map<string, ILineDrive>, tell: (reason: string, severity?: "warning") => void,
): IJointLaw.IRow[] {
  const { anchor } = layout;
  const moved = mechanismMoves(leader, follower, owners, carrier);
  if (spec.type === "linkage") return linkage(spec);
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
  ].map(({ at, round }): ILineStanding => {
    const way = (direction: IAutoMovieVector3): IAutoMovieVector3 =>
      at.axes === "model"
        ? normalize(direction)
        : rotateVector(anchor({ part: at.part }).rotation, normalize(direction));
    // The joint table precedes line assembly. Use the same centreline
    // radius, leaving an invalid margin for assembly to report at its pass.
    const clearance: number = round?.clearance ?? 0;
    return {
      move: moved(at.part),
      at: anchor(at).translation,
      round: round && {
        radius: clearance >= 0 && round.radius + clearance < Infinity ? round.radius + clearance : round.radius,
        axis: round.axis ? way(round.axis) : null,
        side: round.side ? way(round.side) : null,
      },
    };
  });
  meet(
    `Line ${line.id}`,
    stops.map(({ move }) => move),
  );
  const [first, last] = [stops[0]!, stops.at(-1)!];
  const [tip, nock] = first.move.follows ? [first, last] : [last, first];
  // A limb that turns while its string is drawn straight has an exact answer.
  const [draws, bends] = [jointTraits(leader), jointTraits(follower)];
  if (stops.length === 2 && bends.turns && !draws.turns &&
    !leader.reverse && !tip.move.leads && !nock.move.follows) {
    const pivot = follower.frame.translation;
    const { rows, drive } = lineTransmission(
      rotateVector(follower.frame.rotation, bends.way),
      subtract(tip.at, pivot),
      subtract(nock.at, pivot),
      rotateVector(leader.frame.rotation, draws.way),
      leader.travel,
      reach,
      line.length,
    );
    drives.set(follower.id, drive);
    return rows;
  }
  const drawn = (...travels: [number, number]): number => tautLine(
    stops.map(({ move, at, round }): ILineStop => {
      const place: IAutoMovieVector3 = move.place(at, ...travels);
      return round
        ? {
            type: "round",
            at: place,
            radius: round.radius,
            axis: round.axis && move.along(round.axis, ...travels),
            side: round.side && move.along(round.side, ...travels),
          }
        : { type: "point", at: place };
    }),
  ).length;
  const rest: number = drawn(0, 0);
  const slack: number = reach - Math.abs((line.length ?? rest) - rest);
  if (rest <= 0 || slack <= 0)
    throw new RangeError("A line that drives a joint must be tight at rest");
  return follow(
    (lead, follow) => drawn(lead, follow) - rest,
    slack,
    LINE_ROUNDING * rest,
    rest,
    (from, to) => lineBow(stops, from, to),
  );

  // A local offset or a face on a reflected part need not have the same
  // local coordinates. Reflect the resolved source frame in model space.
  function located(
    coupling: IAutoMovieModelCouplingLinkage | IAutoMovieModelCouplingPassing,
    which: "point" | "other",
  ): IAutoMovieTransform {
    const image = layout.images.couplings.get(coupling.id);
    if (image) {
      const { source } = image;
      if (source?.type === "linkage" || source?.type === "passing") {
        const frame = located(source, which);
        return mirrorFrame(
          frame,
          image.mirror,
          mirrorAxis(frame, image.mirror.normal),
        );
      }
    }
    return anchor(
      which === "point"
        ? coupling.point
        : coupling.type === "linkage"
          ? coupling.against
          : coupling.plane,
    );
  }

  function linkage(coupling: IAutoMovieModelCouplingLinkage): IJointLaw.IRow[] {
    const { point, against, along, within } = coupling;
    const near = {
      move: moved(point.part),
      at: located(coupling, "point").translation,
    };
    const far = {
      move: moved(against.part),
      at: located(coupling, "other").translation,
    };
    if (!near!.move.follows)
      throw new RangeError(`${follower.id} must move the point that it keeps from ${leader.id}`);
    meet(`The loop of ${follower.id} and ${leader.id}`, [
      near!.move,
      far!.move,
    ]);
    const way: IAutoMovieVector3 | null = along ? normalize(along) : null;
    const span = (...travels: [number, number]): number => {
      const [a, b] = [near!, far!].map(({ move, at }) =>
        move.place(at, ...travels),
      );
      return way ? dot(way, subtract(a!, b!)) : distance(a!, b!);
    };
    const rest: number = span(0, 0);
    if (way ? !length(way) : !rest)
      throw new RangeError(way
        ? "A direction along which two points keep their distance needs a length"
        : `The points that close the loop of ${follower.id} and ${leader.id} rest at one place, so nothing turns about them`);
    // A row is as exact as the places of both points, which lie as far off as the joints' arms reach.
    const size: number = Math.max(...[near!, far!].flatMap(({ at }) =>
      [leader, follower].map(({ frame }) => distance(at, frame.translation))), Math.abs(rest));
    return follow(
      (lead, follow) => span(lead, follow) - rest,
      within ?? WITHIN,
      ROUNDING * size,
      size,
      (from, to) => {
        if (!way) return distanceBow(near, far, from, to);
        const [a, b] = [near, far].map(({ move, at }) => move.rates(at, from, to));
        return bowOf(a!.speed + b!.speed, a!.acceleration + b!.acceleration);
      },
      (leads) => slide(leads) ?? swing(leads),
    );

    /**
     * Intersect the circle on which a hinge carries one point with the sphere or the plane that
     * the loop keeps, on the branch that the rows before predict.
     */
    function swing(leads: boolean): IClosure["solve"] {
      if (!jointTraits(leads ? follower : leader).turns) return undefined;
      const moving = leads ? near : far;
      const driver = leads ? far : near;
      const rides = (move: IMechanismMove): boolean => leads ? move.follows : move.leads;
      const driven = (move: IMechanismMove): boolean => leads ? move.leads : move.follows;
      if (!rides(moving.move) || driven(moving.move) || rides(driver.move)) return undefined;
      // The point turns as `centre + u cos φ + v sin φ`, read at three places of the hinge.
      const placed = (angle: number): IAutoMovieVector3 =>
        moving.move.place(moving.at, leads ? 0 : angle, leads ? angle : 0);
      const [start, quarter, half] = [placed(0), placed(90), placed(180)];
      const centre: IAutoMovieVector3 = scale(add(start, half), 0.5);
      const u: IAutoMovieVector3 = scale(subtract(start, half), 0.5);
      const v: IAutoMovieVector3 = subtract(quarter, centre);
      const met: number = ROUNDING * size;
      const radius: number = length(u);
      if (radius <= met || (way && hypotBinary64(dot(way, u), dot(way, v)) <= ROUNDING * radius * length(way)))
        return undefined;
      // The span takes the near point from the far one.
      const sense: number = leads ? 1 : -1;
      return (at: number, predicted: number): number | null => {
        const point: IAutoMovieVector3 =
          driver.move.place(driver.at, leads ? at : 0, leads ? 0 : at);
        const offset: IAutoMovieVector3 = subtract(centre, point);
        // `a cos φ + b sin φ = c` keeps the distance, or the travel along the stated direction.
        const [a, b, c]: readonly [number, number, number] = way
          ? [dot(way, u), dot(way, v), sense * rest - dot(way, offset)]
          : [2 * dot(offset, u), 2 * dot(offset, v), rest * rest - dot(offset, offset) - radius * radius];
        const reach: number = hypotBinary64(a, b);
        const closes = (followed: number): boolean =>
          Math.abs(span(leads ? at : followed, leads ? followed : at) - rest) <= met;
        if (reach === 0) return closes(predicted) ? predicted : null;
        const middle: number = atan2Binary64(b, a) * (180 / Math.PI);
        const apart: number = acosBinary64(Math.max(-1, Math.min(1, c / reach))) * (180 / Math.PI);
        const nearest = (angle: number): number =>
          angle + 360 * Math.round((predicted - angle) / 360);
        const [first, second] = [nearest(middle - apart), nearest(middle + apart)];
        const followed: number =
          Math.abs(first - predicted) <= Math.abs(second - predicted) ? first : second;
        // Beyond the reach of the circle, its nearest place closes the loop by rounding alone.
        return Math.abs(c) <= reach || closes(followed) ? followed : null;
      };
    }

    /** Intersect an independent slider's line with the rod sphere, on the side occupied at rest. */
    function slide(leads: boolean): IClosure["solve"] {
      const slider = leads ? follower : leader;
      const traits = jointTraits(slider);
      if (traits.turns || near.move.leads || far.move.follows) return undefined;
      const moving = leads ? near : far;
      const driver = leads ? far : near;
      const axis = rotateVector(slider.frame.rotation, traits.way);
      const initial = subtract(moving.at, driver.at);
      const side: number = Math.sign(dot(initial, axis));
      const rate: number = way ? dot(way, axis) : side;
      if (rate === 0) return undefined;
      return (at: number): number | null => {
        const point = driver.move.place(driver.at, leads ? at : 0, leads ? 0 : at);
        if (way) return dot(way, subtract(point, driver.at)) / rate;
        const offset = subtract(moving.at, point);
        const normal = cross(offset, axis);
        const square: number = rest * rest - dot(normal, normal);
        return square < 0 ? null : side * Math.sqrt(square) - dot(offset, axis);
      };
    }
  }

  function passing(coupling: IAutoMovieModelCouplingPassing): IJointLaw.IRow[] {
    const { point, over } = coupling;
    const { turns, way } = jointTraits(leader);
    if (turns)
      throw new RangeError(`A sliding leader is required at ${leader.id}`);
    if (!moved(point.part).leads)
      throw new RangeError("The passing point must ride the slider");
    const crossed = located(coupling, "other");
    const normal = axis(crossed, "y");
    const rate: number = dot(normal, rotateVector(leader.frame.rotation, way));
    const end = leader.travel;
    const full = follower.travel;
    if (
      rate === 0 ||
      over <= 0 ||
      !end ||
      end <= 0 ||
      !full ||
      full <= 0 ||
      leader.reverse ||
      follower.reverse
    )
      throw new RangeError("A passing drive must cross the plane within its stroke");
    const start: number =
      dot(normal, subtract(crossed.translation, located(coupling, "point").translation)) / rate;
    if (start >= 0 && start < end) {
      const finish = Math.min(end, start + over);
      const rows = [{ leader: 0, follower: 0 }];
      if (start > 0) rows.push({ leader: start, follower: 0 });
      rows.push({ leader: finish, follower: full });
      if (finish < end) rows.push({ leader: end, follower: full });
      return rows;
    }
    throw new RangeError("A passing drive must cross the plane within its stroke");
  }

  /**
   * Follow one of the two joints over the range of the other one, and give the rows by the leader.
   *
   * @param size Reach of what the two joints move, metres, to which a slide is probed in proportion.
   * @param bow How far `miss` leaves a straight line over a quarter of a way, or `null` where
   *   nothing bounds it. A warning names the first two rows with no bound between them.
   */
  function follow(
    miss: (leader: number, follower: number) => number, within: number, met: number,
    size: number,
    bow: (from: IMechanismMove.Travels, to: IMechanismMove.Travels) => number | null,
    explicit?: (leads: boolean) => IClosure["solve"],
  ): IJointLaw.IRow[] {
    // A slide over a loop without a reach changes its distance evenly, so any probe reads it.
    const probeOf = (joint: IAutoMovieModelPlaceJoint): number =>
      jointTraits(joint).turns || size <= 0 ? PROBE : PROBE * size;
    const [leading, following]: readonly [number, number] = [probeOf(leader), probeOf(follower)];
    // Several ribs lead one runner. The first one gives it a range, and it leads none of them at its dead centre.
    const leads: boolean = leader.travel !== undefined &&
      (follower.travel === undefined ||
        !restsDead({ miss, met, probe: [leading, following] }));
    const [driver, followed] = leads ? [leader, follower] : [follower, leader];
    const { minimum, maximum }: IAutoMovieModelTravelRange.IResult = affordanceTravelRange(
      driver,
    );
    if (driver.travel === undefined || minimum === null || maximum === null)
      throw new RangeError(`${leader.id} or ${follower.id} must state its range`);
    const turns: boolean = jointTraits(followed).turns;
    const driverTurns: boolean = jointTraits(driver).turns;
    const driven: IClosure["miss"] = leads ? miss : (lead, follow) => miss(follow, lead);
    const travels = ([a, b]: IClosure.Row): IMechanismMove.Travels => leads ? [a, b] : [b, a];
    /** Each way without a bound, from the row nearer to rest to the farther one. */
    const unbounded: Map<number, Set<number>> = new Map();
    const { rows, stops }: IClosure.IResult = closureRows({
      solve: explicit?.(leads),
      miss: driven,
      opening: (from, to) => {
        const bent: number | null = bow(travels(from), travels(to));
        if (bent === null) {
          const ends: Set<number> = unbounded.get(from[0]) ?? new Set();
          unbounded.set(from[0], ends.add(to[0]));
        }
        return closureOpening(driven, from, to, bent ?? 0, met);
      },
      ends: [minimum, maximum],
      within,
      met,
      most: turns ? TURN * (180 / Math.PI) : Infinity,
      probe: leads ? [leading, following] : [following, leading],
      ...(driverTurns ? { maxStep: 45 } : {}),
    });
    const dead = (at: number): string =>
      `${driver.id} cannot lead ${followed.id} beyond ${at}, where the two stand at a dead centre or out of reach`;
    if (rows.length < 2) throw new RangeError(dead(0));
    for (const at of stops) tell(dead(at));
    const open: number = unbounded.size === 0 ? -1 : rows.findIndex(([at], i) =>
      i > 0 && (unbounded.get(rows[i - 1]![0])?.has(at) || unbounded.get(at)?.has(rows[i - 1]![0])));
    if (open > 0)
      tell(
        `The line that moves ${followed.id} may change its side of a round body, or a neighbour may come within one, between ${rows[open - 1]![0]} and ${rows[open]![0]} of ${driver.id}, so its length there is read at three places and has no bound`,
        "warning",
      );
    const stated: IAutoMovieModelTravelRange.IResult = affordanceTravelRange(
      followed,
    );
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
      if (points[0]!.leader > minimum)
        points.unshift({ ...points[0]!, leader: minimum });
      if (points.at(-1)!.leader < maximum)
        points.push({ ...points.at(-1)!, leader: maximum });
      return points;
    }
    // Where the leader turns back, one place of it would be two of its follower.
    const rest: number = rows.findIndex(([at]) => at === 0);
    const sense: number = Math.sign(
      (points[rest + 1] ?? points[rest])!.leader - points[points[rest + 1] ? rest : rest - 1]!.leader,
    );
    const rises = (i: number): boolean => sense * (points[i]!.leader -
      points[i -
      1]!.leader) >
      0;
    let [from, to] = [rest, rest];
    while (from > 0 && rises(from)) --from;
    while (to < points.length - 1 && rises(to + 1)) ++to;
    const kept: IJointLaw.IRow[] = points.slice(from, to + 1);
    for (
      const at of
      [...(from > 0 ? [kept[0]!] : []), ...(to < points.length - 1 ? [kept.at(-1)!] : [])]
    )
      tell(`${leader.id} turns back at ${at.leader}, so it leads ${follower.id} no farther than ${at.follower}, and ${follower.id} must lead`);
    return sense < 0 ? kept.reverse() : kept;
  }

  /** Check that both joints move what a mechanism joins, and no other joint moves a part of it alone. */
  function meet(what: string, moves: readonly IMechanismMove[]): void {
    if (
      !moves.some(({ leads }) => leads) ||
      !moves.some(({ follows }) => follows)
    )
      throw new RangeError(`${what} must hold or pass what ${leader.id} and ${follower.id} carry`);
    const apart: IMechanismMove | undefined = moves.find(
      ({ others }) => others !== moves[0]!.others,
    );
    if (apart)
      throw new RangeError(`${what} changes with another joint, since ${apart.others || moves[0]!.others} moves a part of it alone`);
  }
}

type Layout = ReturnType<typeof placeModel>;

/** What is read of a placed model. */
interface ILayout extends Pick<Layout, "anchor"> {
  readonly images: Pick<Layout["images"], "couplings">;
  readonly input: Pick<Layout["input"], "lines">;
}

/** How far a loop may be open between two rows, metres, matching `IAutoMovieModelCouplingLinkage.within` default. */
const WITHIN: number = 1e-5;

/** The share of the size of a loop that counts as rounding: a few thousand roundings of its places. */
const ROUNDING: number = 1e-12;

/** The same for a line, whose length settles over the bodies it passes. */
const LINE_ROUNDING: number = 1e-10;

/** The farthest that a followed joint turns between two rows, radians, so that it cannot reach the other side of a loop. */
const TURN: number = 0.1;

/**
 * Degrees of a turn, or share of the size of a loop on a slide, over which the change of a distance
 * is read.
 *
 * At a dead centre two readings to both sides part by the cube of the share, about 1e-15 of the
 * size. The limit there is twice the rounding of a row, at least 2e-12 of the size, so a dead centre
 * is told at every size.
 */
const PROBE: number = 1e-5;
