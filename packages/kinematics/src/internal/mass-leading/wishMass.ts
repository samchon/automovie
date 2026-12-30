import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  AutoMovieResolvedNumbers,
  IAutoMovieDirections,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStatement,
  IAutoMovieStagingAimFrame,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { holdOf } from "../contact-resting/holdOf";
import { holdsPlace } from "../contact-resting/holdsPlace";
import { meetByRoot } from "../contact-resting/meetByRoot";
import { placesRootAlone } from "../contact-resting/placesRootAlone";
import type { IMoving } from "../frame-moving/IMoving";
import { activeAt } from "../frame-moving/activeAt";
import { frameMotion } from "../frame-moving/frameMotion";
import { readJointValues } from "../frame-moving/readJointValues";
import { readPose } from "../frame-moving/readPose";
import { speedOfPoint } from "../frame-moving/speedOfPoint";
import { bodiesRead } from "../frame-owners/bodiesRead";
import { ownersOfFrame } from "../frame-owners/ownersOfFrame";
import type { ITimed } from "../leg-solving/ITimed";
import type { IMovingContact } from "../mass-movement/IMovingContact";
import { findPieces } from "../pose-joining/findPieces";
import { statementInterval } from "../schedule-setting/statementInterval";
import { linkFrame } from "../staging-reporting/linkFrame";
import type { IPosedTarget } from "../target-solving/IPosedTarget";
import { approachOf } from "../target-solving/approachOf";
import type { IMassGroup } from "./IMassGroup";
import { massAlong } from "./massAlong";
import { massAt } from "./massAt";
import { massOver } from "./massOver";
import { placeByContacts } from "./placeByContacts";
import { placesRoot } from "./placesRoot";
import { prepareMassReaders } from "./prepareMassReaders";
import { supportAnchor } from "./supportAnchor";
import { supportFlights } from "./supportFlights";

/**
 * List the places that are wanted of the common mass of a group, in order of time.
 *
 * A wish for the mass says so itself. A pose that was solved because a wish needs the root
 * says where the mass has to be then. When both ask at one second, the explicit mass wish
 * decides its stated directions. A contact alone gives no pose for the directions left open.
 * One that no joint can meet, as a seat below a pelvis, gives the mass its place in the
 * directions that it holds.
 *
 * Between supports the mass leads the pose. A reach or a turn in flight cannot change its
 * arc. Before solving those poses, the declared root goals already tell where to head, and so do
 * the contacts with other moving bodies that no joint can meet.
 *
 * A wish that leaves axes of its frame open leaves the mass free along these, however they lie
 * in the world.
 *
 * @param targets The poses through which the movement was led.
 * @param initial The state already found for the beginning of the group.
 * @param corrections The preceding round's corrections, already included in `pieces`.
 * @param massOf Readers for these same pieces, shared with the boundary states and contact loads.
 */
export function wishMass(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { body, phases, until }: IMassGroup,
  targets: readonly IPosedTarget[],
  initial?: AutoMovieKinematicsMassMovement.IState,
  corrections: readonly IAutoMovieResolvedPieces[] = [],
  groups: readonly IMassGroup[] = [],
  massOf: ReturnType<typeof prepareMassReaders> = prepareMassReaders(timed, pieces),
): IAutoMovieStagingResult<readonly IWish[]> {
  const { passes, staging, schedule } = timed;
  const { start } = phases[0]!.interval;
  const { end } = phases.at(-1)!.interval;
  // Read the incoming phase at a cut. No representable interior time is required.
  const phaseAt = (second: number): number => {
    let low: number = 0;
    let high: number = phases.length - 1;
    while (low < high) {
      const middle: number = (low + high) >>> 1;
      if (second <= phases[middle]!.interval.end) high = middle;
      else low = middle + 1;
    }
    return low;
  };
  const bodiesAt = (second: number): readonly number[] => phases[phaseAt(second)]!.bodies;
  const isCut = (second: number): boolean => second < end && phases[phaseAt(second)]!.interval.end === second;
  const anchors = new Map<number, ReturnType<typeof supportAnchor>>();
  const anchorOf = (relation: number): ReturnType<typeof supportAnchor> => {
    const known = anchors.get(relation);
    if (known) return known;
    const anchor = supportAnchor(timed, pieces, body, relation, start);
    anchors.set(relation, anchor);
    return anchor;
  };
  const isInside = (second: number): boolean => start < second && second <= end;
  const wishes: IWish[] = [];
  const roots = new Map<number, number>();
  const transfers = new Map<number, number[]>();
  const flights = supportFlights(timed, { body, phases });
  const fliesAt = (second: number): boolean => flights.some(
    ({ before, after }) => before.interval.end <= second && second <= after.interval.start,
  );
  const preview: boolean = targets.length === 0 && flights.length > 0;
  // Independent instants share no axes. Keep the declaration order at a
  // common instant until the final public ordering by time and statement.
  const bySecond = new Map<number, IWish[]>();
  const posedAt = new Set<number>();
  let firstWish = Infinity;
  let lastWish = -Infinity;
  const addWish = (wish: IWish): void => {
    wishes.push(wish);
    const same = bySecond.get(wish.second);
    if (same) same.push(wish);
    else bySecond.set(wish.second, [wish]);
    firstWish = Math.min(firstWish, wish.second);
    lastWish = Math.max(lastWish, wish.second);
  };
  const coveredAt = (second: number): readonly IAutoMovieVector3[] =>
    (bySecond.get(second) ?? []).flatMap(({ along }) => along.map(({ direction }) => direction));

  for (const [number, wish] of staging.statements.entries()) {
    const { statement, frames, rank } = wish;
    if (statement.type !== "goal" || statement.aim.type !== "frame") continue;
    if (placesRoot(wish, body)) {
      const second = statementInterval(staging, schedule.seconds, number).start;
      if (isInside(second)) {
        roots.set(number, second);
        if (statement.aim.tolerance?.distance !== undefined && isCut(second)) {
          const same = transfers.get(second);
          if (same) same.push(number);
          else transfers.set(second, [number]);
        }
      }
      continue;
    }
    const own = frames[1]!;
    if (
      own.type !== "derived" ||
      own.rule.type !== "mass" ||
      !own.bodies.includes(body)
    )
      continue;
    const relative: boolean = ownersOfFrame(frames[0]!).includes(body);
    const interval = statementInterval(staging, schedule.seconds, number);
    for (const second of new Set([interval.start, interval.end])) {
      if (!isInside(second)) continue;
      let goal: IAutoMovieResolvedStatement = wish;
      if (relative) {
        // A reference carried by the body cannot lead its own translation.
        // A rigid hold, however, gives that reference an independent frame.
        const target = anchoredFrame(frames[0]!, phaseAt(second), second);
        if (!target.success) return target;
        if (target.value === null) continue;
        goal = { ...wish, frames: [target.value, ...frames.slice(1)] };
      }
      const centre: IAutoMovieStagingResult<IAutoMovieVector3> = wishedCentre(
        second,
        goal,
      );
      if (!centre.success) return centre;
      const along: IAutoMovieStagingResult<IWish["along"]> = alongOf(
        second,
        goal,
        centre.value,
      );
      if (!along.success) return along;
      if (along.value.length === 0) continue;
      // Explicit mass goals already own these axes. The complementary pose
      // below cannot recover their remaining allowance at a support change.
      addWish({
        second,
        along: along.value,
        statement: number,
        rank,
        weight: 1,
      });
    }
  }
  for (const { second, statements, laid, knot } of targets) {
    if (!laid.some((one) => one.body === body && one.root)) continue;
    posedAt.add(second);
    if (!isInside(second)) continue;
    // A joint target may open the root to solve a reach. That freedom says nothing
    // about where the mass must go. Root goals below still supply their own axes.
    if (fliesAt(second)) continue;
    const covered: readonly IAutoMovieVector3[] = coveredAt(second);
    const active: readonly number[] = [
      ...activeAt(staging, schedule.seconds, second),
    ];
    // A seat gives its pelvis a place, and only in the directions that it holds. A wish for the root
    // says where the rest of it goes.
    const seats: readonly number[] = active.some((number) =>
      staging.statements[number]!.statement.type === "goal" &&
      timed.reads.statements[number]!.may.some((one) => one.body === body && one.root),
    ) ? [] : active.filter((number) => placesRootAlone(timed, body, number));
    if (covered.length > 0 && seats.length === 0) {
      // The contact solve also places the root when a mass goal opens it. Only a
      // separate pose request can make that placement a target for the free axes.
      const other: readonly number[] = statements.filter((number) =>
        !bySecond.get(second)?.some((wish) => wish.statement === number) &&
        timed.reads.statements[number]!.may.some((one) => one.body === body),
      );
      if (other.length > 0 && other.every((number) =>
        staging.statements[number]!.statement.type === "relation",
      )) continue;
    }
    const seated: IAutoMovieVector3[] = [];
    for (const number of seats) {
      const held: IAutoMovieStagingResult<readonly IAutoMovieVector3[]> = heldBy(
        number,
        second,
      );
      if (!held.success) return held;
      seated.push(...held.value);
    }
    const open: readonly IAutoMovieVector3[] = seats.length === 0
      ? openDirections(covered)
      : basisOf([...covered, ...seated]).slice(basisOf(covered).length);
    if (open.length === 0) continue;
    // A contact or a goal can place the root independently of the joints.
    // Use the arm to the corrected centre on just those directions, so that
    // rootUnderMass recovers the solved root there.
    const settled = second === end && end === until && !covered.length && !seats.length
      ? settledRoot(statements)
      : null;
    let pose: IAutoMovieResolvedPose = knot.pose;
    let fixed: readonly IAutoMovieVector3[] = [];
    if (corrections.some((one) =>
      one.body === body && one.interval.start <= second && second <= one.interval.end,
    )) {
      if (statements.some((number) => holdsPlace(staging, body, number)))
        fixed = WORLD_AXES;
      else {
        const axes: IAutoMovieVector3[] = [...seated, ...(settled?.axes ?? [])];
        for (const number of statements) {
          const goal = staging.statements[number]!;
          if (!placesRoot(goal, body)) continue;
          const along = alongOf(second, goal, { x: 0, y: 0, z: 0 });
          if (!along.success) return along;
          for (const { direction } of along.value) axes.push(direction);
        }
        fixed = basisOf(axes);
      }
      if (fixed.length) {
        const side = sideAt(second);
        const current = findPieces(pieces, body, second, side);
        if (current?.place && current.attitude) {
          const values = readJointValues(current, second, side);
          pose =
            { bodies: pose.bodies.map((one) => one.body === body ? { ...one, values } : one) };
        }
      }
    }
    const mass = massAt(
      passes,
      staging,
      pose,
      bodiesAt(second),
      "centre",
    );
    if (!mass.success) return mass;
    let centre: IAutoMovieVector3 = mass.value.centre;
    if (pose !== knot.pose && fixed.length < 3) {
      const prior = massAt(passes, staging, knot.pose, bodiesAt(second), "centre");
      if (!prior.success) return prior;
      const change = AutoMovieGeometryVector3.subtract(
        centre,
        prior.value.centre,
      );
      centre = prior.value.centre;
      for (const axis of fixed)
        centre =
          AutoMovieGeometryVector3.addScaled(centre, axis, AutoMovieGeometryVector3.dot(change, axis));
    }
    if (settled) {
      const root = pose.bodies.find((one) => one.body === body)!.root;
      const delta = AutoMovieGeometryVector3.subtract(settled.position, root.position);
      const shift = settled.axes.reduce((sum, axis) =>
        AutoMovieGeometryVector3.addScaled(sum, axis, AutoMovieGeometryVector3.dot(delta, axis)),
      { x: 0, y: 0, z: 0 });
      // Replacing a small residual over a short final hold changes its acceleration.
      if (AutoMovieGeometryVector3.length(shift) > staging.staging.tolerance.distance)
        centre = AutoMovieGeometryVector3.add(centre, shift);
    }
    const rootStatements: readonly number[] = seats.length === 0
      ? statements.filter((number) => placesRoot(staging.statements[number]!, body))
      : seats;
    const pool: readonly number[] = rootStatements.length > 0 ? rootStatements : statements;
    const statement: number = pool.reduce((
      best,
      one,
    ) =>
      (staging.statements[one]!.rank ?? Infinity) < (staging.statements[best]!.rank ?? Infinity)
        ? one
        : best,
    );
    // A solved pose may already have spent some of the distance allowed
    // by a goal. Keep the original interval when pressure is shared anew.
    const bounds: IWish["along"][number][] = [];
    if (!seats.length && isCut(second)) {
      // A simultaneous root declaration can be outside the statements that
      // opened this pose. It still constrains the same physical transfer.
      for (const number of new Set([...statements, ...(transfers.get(second) ?? [])])) {
        const goal = staging.statements[number];
        if (!goal) continue;
        const { statement } = goal;
        if (statement.type !== "goal" || statement.aim.type !== "frame") continue;
        // Explicit mass axes are already in covered, with their original limits.
        if (!placesRoot(goal, body) || statement.aim.tolerance?.distance === undefined) continue;
        const wanted = wishedCentre(second, goal);
        if (!wanted.success) return wanted;
        const axes = alongOf(second, goal, wanted.value);
        if (!axes.success) return axes;
        bounds.push(...axes.value);
      }
    }
    const directions = bounds.length ? openDirections(covered, bounds.map((axis) => axis.direction)) : open;
    addWish({
      second,
      ...obliqueLimits(directions, bounds),
      along: directions.map((direction) => {
        const place = AutoMovieGeometryVector3.dot(direction, centre);
        const matching = bounds.filter((one) =>
          one.within && AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(direction, one.direction)) <=
            16 * Number.EPSILON,
        );
        if (!matching.length) return { direction, place };
        let least = -Infinity;
        let most = Infinity;
        for (const goal of matching) {
          const same = AutoMovieGeometryVector3.dot(direction, goal.direction) > 0;
          least = Math.max(least, same ? goal.within!.least : -goal.within!.most);
          most = Math.min(most, same ? goal.within!.most : -goal.within!.least);
        }
        // Conflicting declarations keep their ranked pose and its findings.
        return least <= most ? { direction, place, within: { least, most } } : { direction, place };
      }),
      statement,
      rank: staging.statements[statement]!.rank,
      weight: 1,
    });
  }
  const contacts: ReturnType<typeof placeByContacts> = placeByContacts(
    timed,
    pieces,
    { body, phases },
    groups,
    { anchorOf, massOf },
  );
  if (!contacts.success) return contacts;
  for (const { second, relation, centre, open } of contacts.value) {
    // A pose that was solved for the contact has said it above.
    if (posedAt.has(second) && !fliesAt(second)) continue;
    const axes: readonly IAutoMovieVector3[] = openDirections([
      ...coveredAt(second),
      ...open,
    ]);
    if (axes.length > 0)
      addWish({
        second,
        along: axes.map((direction) => ({ direction, place: AutoMovieGeometryVector3.dot(direction, centre) })),
        statement: relation,
        rank: staging.statements[relation]!.rank,
        weight: 1,
      });
  }
  for (const [number, second] of roots) {
    const wish = staging.statements[number]!;
    const { rank } = wish;
    const inFlight: boolean = fliesAt(second);
    // A later support can set the departure speed before the current cut.
    // Until its pose is available the target still supplies its own interval.
    const transfer = transfers.get(second)?.includes(number);
    if (!preview && !inFlight && !transfer && second <= until) continue;
    const basis: IAutoMovieVector3[] = [...basisOf(coveredAt(second))];
    if (basis.length >= 3) continue;
    let centre: IAutoMovieVector3;
    if (preview || inFlight || transfer) {
      const wanted = wishedCentre(second, wish);
      if (!wanted.success) return wanted;
      centre = wanted.value;
    } else {
      const mass = massOver(timed, pieces, bodiesAt(second), massOf)(
        second,
        sideAt(second),
      );
      if (!mass.success) return mass;
      centre = mass.value.centre;
    }
    const along: IAutoMovieStagingResult<IWish["along"]> = alongOf(
      second,
      wish,
      centre,
    );
    if (!along.success) return along;
    const fresh: IWish["along"][number][] = [];
    for (const { direction, within } of along.value) {
      const unit: IAutoMovieVector3 | null = orthogonalUnit(direction, basis);
      if (unit === null) continue;
      basis.push(unit);
      fresh.push({
        direction: unit,
        place: AutoMovieGeometryVector3.dot(unit, centre),
        ...(within && AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(unit, direction)) <=
          16 * Number.EPSILON ? { within } : {}),
      });
    }
    // One that states an attitude alone or only repeats covered directions wants nothing new.
    if (fresh.length > 0)
      addWish({
        second, along: fresh, statement: number, rank, weight: 1,
        ...(transfer && obliqueLimits(fresh.map(({ direction }) => direction), along.value)),
      });
  }
  const { gravity } = staging.staging;
  const fall: number = AutoMovieGeometryVector3.length(gravity);
  const wait: number | null = waitUntil();
  if (wait !== null || (fall > 0 && flights.length > 0)) {
    const base = initial === undefined
      ? massOver(timed, pieces, bodiesAt(start), massOf)(start, "right")
      : { success: true as const, value: initial };
    if (!base.success) return base;
    if (wait !== null && AutoMovieGeometryVector3.length(base.value.velocity) === 0)
      addWish({ second: wait, statement: -1, rank: null, weight: 1, along: massAlong(base.value.centre) });
    // Without gravity a flight needs no height over its supports.
    const up: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
      gravity,
      fall > 0 ? -1 / fall : 0,
    );
    for (const { before, after } of fall > 0 ? flights : []) {
      for (const phase of [before, after]) {
        const landing: boolean = phase === after;
        const second: number = landing
          ? phase.interval.start
          : phase.interval.end;
        const terminal: boolean = landing && phase.interval.end === end &&
          lastWish <= second;
        const covered = coveredAt(second);
        const axes = terminal ? openDirections(covered) : [up].filter(
          () => !covered.some((axis) => Math.abs(AutoMovieGeometryVector3.dot(axis, up)) > DEPENDENT),
        );
        if (axes.length === 0) continue;
        const posed: IAutoMovieVector3 | null = targets.find((one) =>
          one.second === second && one.laid.some((part) => part.body === body && part.root),
        )?.knot.pose.bodies.find((one) => one.body === body)?.root.position ?? null;
        const placed = overSupport(
          phase,
          second,
          landing ? "right" : "left",
          axes,
          base.value.centre,
          posed,
        );
        if (!placed.success) return placed;
        if (placed.value.length > 0)
          addWish({ second, along: placed.value, statement: -1, rank: null, weight: 1 });
        // After a displaced flight arrival (e.g. a mid-air bump), recover toward the
        // natural stance offset over the landing supports by the end of the uncommanded
        // terminal stance, leaving undisplaced hops over asymmetric supports untouched.
        if (terminal && posed !== null && phase.interval.end > second) {
          const horizontal: readonly IAutoMovieVector3[] = axes.filter(
            (axis) => Math.abs(AutoMovieGeometryVector3.dot(axis, up)) <= DEPENDENT,
          );
          if (horizontal.length > 0) {
            const settled = overSupport(
              phase,
              phase.interval.end,
              "left",
              horizontal,
              base.value.centre,
              null,
            );
            if (!settled.success) return settled;
            const differs: boolean = settled.value.some(({ direction, place }) => {
              const atLanding = placed.value.find(
                (one) => Math.abs(AutoMovieGeometryVector3.dot(one.direction, direction)) > 1 - DEPENDENT,
              );
              return atLanding !== undefined &&
                Math.abs(place - AutoMovieGeometryVector3.dot(atLanding.direction, direction) * atLanding.place) >
                  staging.staging.tolerance.distance;
            });
            if (differs)
              addWish({
                second: phase.interval.end,
                along: settled.value,
                statement: -1,
                rank: null,
                weight: 1,
              });
          }
        }
      }
    }
  }
  return {
    success: true,
    value: wishes.sort(
      (a, b) => a.second - b.second || a.statement - b.statement,
    ),
  };

  /** Substitute only references whose complete transform follows a known contact. */
  function anchoredFrame(
    frame: IAutoMovieResolvedFrame,
    index: number,
    second: number,
  ): IAutoMovieStagingResult<IAutoMovieResolvedFrame | null> {
    if (frame.type === "derived") {
      if (frame.rule.type === "held" || frame.rule.type === "delayed")
        return { success: true, value: frame };
      if (frame.bodies.includes(body) || frame.rule.type === "base")
        return { success: true, value: null };
      const of: IAutoMovieResolvedFrame[] = [];
      for (const member of frame.of) {
        const bound = anchoredFrame(member, index, second);
        if (!bound.success || !bound.value) return bound;
        of.push(bound.value);
      }
      return { success: true, value: { ...frame, of } };
    }
    if (frame.body !== body) return { success: true, value: frame };
    if (frame.type !== "fixed") return { success: true, value: null };
    // A continuing hold occurs on both sides. A newly placed contact may
    // first appear on the right. Leave competing placements to the pose.
    const seen = new Set<number>();
    let fixed: IAutoMovieResolvedFrame | null = null;
    for (let i = index; i < phases.length && phases[i]!.interval.start <= second; ++i) {
      for (const { at: { relation } } of phases[i]!.contacts) {
        if (seen.has(relation)) continue;
        seen.add(relation);
        const pair = staging.statements[relation]!.frames;
        if (!pair.some((site) => site.type === "fixed" && site.body === body && site.link === frame.link)) continue;
        const support = anchorOf(relation);
        if (!support.success) return support;
        if (!support.value?.bind || support.value.own.link !== frame.link) continue;
        if (fixed) return { success: true, value: null };
        fixed = support.value.bind(frame);
      }
    }
    return { success: true, value: fixed };
  }

  /**
   * Until when a mass at rest stays where it is, or `null` when nothing says so.
   *
   * What asks for its first place says when the way there begins. Goals that place the root decide that, whatever
   * contact begins with them. Without one, everything that begins there and moves the body has to say it, because
   * the mass serves them all, and the earliest begin counts. The mass can only stay while the same contacts bear it.
   */
  function waitUntil(): number | null {
    const first: number = firstWish;
    if (first === Infinity || (flights.length > 0 && first >= flights[0]!.before.interval.end)) return null;
    const begun: readonly number[] = staging.statements.flatMap((_, number) =>
      timed.reads.statements[number]!.may.some((one) => one.body === body) &&
        statementInterval(staging, schedule.seconds, number).start === first
        ? [number]
        : [],
    );
    const placing: readonly number[] = begun.filter((number) => placesRoot(staging.statements[number]!, body));
    let until: number = first;
    for (const number of placing.length > 0 ? placing : begun) {
      const from = approachOf(staging.statements[number]!)?.from ?? null;
      if (from === null) return null;
      until = Math.min(until, schedule.seconds[from]!);
    }
    if (until <= start || until >= first) return null;
    const relationsOf = ({ contacts }: IMassGroup.IPhase): string =>
      contacts.map(({ at }) => at.relation).sort((a, b) => a - b).join(",");
    // A release at the approach itself needs the preceding stance for
    // transfer. A moving patch or varying load can also redistribute the
    // weight while every relation keeps its number.
    const opening = phases[0]!;
    if (AutoMovieGeometryVector3.length(staging.staging.gravity) > 0 && !opening.contacts.length)
      return null;
    const bodies = opening.bodies.join(",");
    const relations = relationsOf(opening);
    for (const phase of phases) {
      if (phase.interval.start > until) break;
      if (phase !== opening &&
        (phase.bodies.join(",") !== bodies || relationsOf(phase) !== relations)) return null;
      if (phase.contacts.some(({ moves, patches, load, slides, passes }: IMovingContact) =>
        moves || patches || load || slides?.length || passes)) return null;
    }
    return until;
  }

  /**
   * Prefer the original clearance above a support. At a terminal catch with
   * no further destination, its translation also supplies the travel.
   * Only directions fixed by the contact count, in the axes of its first frame.
   *
   * @param posed Where the root is in the solved pose of that second, which meets the contacts already, or `null`.
   */
  function overSupport(
    phase: IMassGroup.IPhase,
    second: number,
    side: AutoMovieCompilerSide,
    axes: readonly IAutoMovieVector3[],
    centre: IAutoMovieVector3,
    posed: IAutoMovieVector3 | null,
  ): IAutoMovieStagingResult<IWish["along"]> {
    const contacts: NonNullable<ReturnType<typeof supportAnchor>["value"]>[] = [];
    for (const { at: { relation } } of phase.contacts) {
      const support = anchorOf(relation);
      if (!support.success) return support;
      if (support.value) contacts.push(support.value);
    }
    if (contacts.length === 0) return { success: true, value: [] };
    const sites = contacts.map((one) => one.own);
    const frames = contacts.map((one) => one.anchor);
    const anchors = frameMotion(
      timed,
      pieces,
      posed ? [...frames, ...sites, linkFrame(body, 0)] : frames,
      second,
      side,
    );
    if (!anchors.success) return anchors;
    // A laid root carries the actual joints, including those that its target
    // did not ask to move. Its own place is that of the target, because the
    // movement goes where the mass went before. Before it is laid only the start is known.
    let own: readonly IMoving[];
    if (posed) {
      own = anchors.value.slice(frames.length);
      const mass = massOver(timed, pieces, [body], massOf)(second, side);
      if (!mass.success) return mass;
      centre =
        AutoMovieGeometryVector3.add(posed, AutoMovieGeometryVector3.subtract(mass.value.centre, own.at(-1)!.at.position));
    } else {
      const placed = frameMotion(timed, pieces, sites, start, "right");
      if (!placed.success) return placed;
      own = placed.value;
    }
    const amounts = axes.map(() => ({ sum: 0, count: 0 }));
    for (const [index, support] of contacts.entries()) {
      const site = own[index]!;
      const anchor = support.read([anchors.value[index]!, site]);
      const shift = AutoMovieGeometryVector3.subtract(
        anchor.position,
        site.at.position,
      );
      for (const [i, direction] of axes.entries()) {
        if (!anchor.holds(direction)) continue;
        if (!posed)
          amounts[i]!.sum += AutoMovieGeometryVector3.dot(direction, shift);
        ++amounts[i]!.count;
      }
    }
    return {
      success: true,
      value: axes.flatMap((direction, i) => {
        const { sum, count } = amounts[i]!;
        return count
          ? [
              {
                direction,
                place: AutoMovieGeometryVector3.dot(direction, centre) + sum / count,
              },
            ]
          : [];
      }),
    };
  }

  /**
   * A balance interval can end on a pose seeded before its opening root was solved.
   * Keep that translation only while the same stationary contacts and balance
   * request continue alone. The terminal joints still decide the mass offset.
   */
  function settledRoot(statements: readonly number[]): {
    readonly position: IAutoMovieVector3;
    readonly axes: readonly IAutoMovieVector3[];
  } | null {
    const phase = phases.at(-1)!;
    if (phase.bodies.length !== 1 || phase.burdens.length || !phase.contacts.length ||
      phase.contacts.some(({ moves, slides, load, passes }) => moves || slides?.length || load || passes))
      return null;
    let balance: number | undefined;
    for (const number of statements) {
      // A target pools all the bodies solved at this second. Another
      // body's simultaneous goal does not end this one's balance interval.
      if (!timed.reads.statements[number]!.unknowns.some((one) => one.body === body)) continue;
      const { statement } = staging.statements[number]!;
      if (statement.type === "relation" && phase.contacts.some(({ at }) => at.relation === number))
        continue;
      if (balance !== undefined || statement.type !== "goal" || statement.aim.type !== "measure" ||
        statement.aim.measure.type !== "support") return null;
      balance = number;
    }
    if (balance === undefined) return null;
    const since = statementInterval(staging, schedule.seconds, balance).start;
    if (since < start || since >= end) return null;
    // A cut for another body must not end a stationary hold. A change
    // of support, carrier or burden anywhere inside the hold does.
    for (let i = phases.length - 2; i >= 0 && phases[i]!.interval.end > since; --i) {
      const prior = phases[i]!;
      if (prior.bodies.length !== 1 || prior.burdens.length ||
        prior.contacts.length !== phase.contacts.length ||
        prior.contacts.some(({ at, moves, slides, load, passes }) =>
          moves || slides?.length || load || passes ||
          !phase.contacts.some((one) => one.at.relation === at.relation))) return null;
    }
    let prior: IPosedTarget | undefined;
    for (const target of targets) {
      if (target.second < since || target.second >= end ||
        !target.laid.some((part) => part.body === body)) continue;
      if (target.second !== since || !target.statements.includes(balance)) return null;
      prior = target;
    }
    if (!prior || !prior.laid.some((part) => part.body === body && part.root)) return null;
    const axes: IAutoMovieVector3[] = [];
    for (const number of prior.statements) {
      const goal = staging.statements[number]!;
      if (!placesRoot(goal, body)) continue;
      const { statement } = goal;
      if (statement.type !== "goal" || statement.aim.type !== "frame" || statement.aim.velocity)
        return null;
      const along = alongOf(since, goal, { x: 0, y: 0, z: 0 });
      if (!along.success) return null;
      for (const { direction } of along.value) axes.push(direction);
    }
    const root = prior.knot.pose.bodies.find((one) => one.body === body)?.root;
    return root && axes.length ? { position: root.position, axes: basisOf(axes) } : null;
  }

  /** Where the mass is when the root is shifted so far that the wish is met. */
  function wishedCentre(
    second: number,
    wish: IAutoMovieResolvedStatement,
  ): IAutoMovieStagingResult<IAutoMovieVector3> {
    const side: AutoMovieCompilerSide = sideAt(second);
    const pose: IAutoMovieStagingResult<IAutoMovieResolvedPose> = readPose({
      passes,
      staging,
      pieces,
      bodies: new Set([
        body,
        ...bodiesAt(second),
        ...wish.frames.slice(0, 2).flatMap((frame) => bodiesRead(staging, frame)),
      ]),
      second,
      side,
    });
    if (!pose.success) return pose;
    const mass = massAt(
      passes,
      staging,
      pose.value,
      bodiesAt(second),
      "centre",
    );
    if (!mass.success) return mass;
    const met: IAutoMovieStagingResult<IAutoMovieResolvedPose> = meetByRoot(
      timed,
      pieces,
      pose.value,
      second,
      wish,
      body,
    );
    if (!met.success) return met;
    const placeIn = ({ bodies }: IAutoMovieResolvedPose): IAutoMovieVector3 =>
      bodies.find((one) => one.body === body)!.root.position;
    return {
      success: true,
      value: AutoMovieGeometryVector3.add(
        mass.value.centre,
        AutoMovieGeometryVector3.subtract(
          placeIn(met.value),
          placeIn(pose.value),
        ),
      ),
    };
  }

  /** Along which directions a wish holds the mass, and where. */
  function alongOf(
    second: number,
    { statement, frames }: IAutoMovieResolvedStatement,
    centre: IAutoMovieVector3,
  ): IAutoMovieStagingResult<IWish["along"]> {
    const aim: AutoMovieResolvedNumbers<IAutoMovieStagingAimFrame> | undefined =
      statement.type === "goal" && statement.aim.type === "frame"
        ? statement.aim
        : undefined;
    const hold: IAutoMovieDirections = aim?.hold ?? {};
    const own: IAutoMovieResolvedStatement["frames"][number] = frames[1]!;
    const linear: IAutoMovieVector3 | undefined = second === end && own.type === "derived" && own.rule.type === "mass" &&
      aim?.speedTolerance !== undefined ? aim.velocity?.linear : undefined;
    const isOpen: readonly boolean[] = (["x", "y", "z"] as const).map(
      (name) => hold[name]?.type === "open",
    );
    const distance = aim?.tolerance?.distance;
    if (!isOpen.includes(true) && !linear && distance === undefined)
      return { success: true, value: massAlong(centre) };
    const target: IAutoMovieStagingResult<readonly IMoving[]> = frameMotion(
      timed,
      pieces,
      [frames[0]!],
      second,
      sideAt(second),
    );
    if (!target.success) return target;
    const { at, velocity }: IMoving = target.value[0]!;
    // Relative velocity is measured in the target's axes at the wanted centre.
    const rate: IAutoMovieVector3 | undefined = linear && AutoMovieGeometryVector3.add(
      speedOfPoint(velocity, AutoMovieGeometryVector3.subtract(centre, at.position)),
      AutoMovieGeometryQuaternion.rotateVector(at.rotation, linear),
    );
    return {
      success: true,
      value: massAlong(centre, { rotation: at.rotation, isOpen }, rate, distance),
    };
  }

  /** Directions of the world in which a relation holds the places of its frames together. */
  function heldBy(
    relation: number,
    second: number,
  ): IAutoMovieStagingResult<readonly IAutoMovieVector3[]> {
    const hold = holdOf(staging, relation);
    const held: readonly IAutoMovieVector3[] = (["x", "y", "z"] as const).flatMap(
      (name, axis) => {
        const type = hold[name]?.type ?? "held";
        return type === "held" || type === "kept" ? [WORLD_AXES[axis]!] : [];
      },
    );
    // All three together span the world, however the frame lies in it.
    if (held.length === 0 || held.length === 3)
      return { success: true, value: held };
    const frame = frameMotion(
      timed,
      pieces,
      [staging.statements[relation]!.frames[0]!],
      second,
      sideAt(second),
    );
    if (!frame.success) return frame;
    const { rotation } = frame.value[0]!.at;
    return {
      success: true,
      value: held.map((axis) =>
        AutoMovieGeometryQuaternion.rotateVector(rotation, axis),
      ),
    };
  }

  function sideAt(second: number): AutoMovieCompilerSide {
    return second === schedule.seconds[0] ? "right" : "left";
  }
}

type IWish = AutoMovieKinematicsMassMovement.IWish;

/** The pose axes stay orthogonal. An inequality that crosses one of
 * them retains its own normal and both endpoints for the pressure fit. */
function obliqueLimits(
  axes: readonly IAutoMovieVector3[],
  bounds: IWish["along"],
): Pick<IWish, "transferLimits"> {
  const transferLimits = bounds.flatMap(({ direction, within }) => {
    if (!within || !axes.some((axis) => Math.abs(AutoMovieGeometryVector3.dot(axis, direction)) > DEPENDENT))
      return [];
    if (axes.some((axis) =>
      AutoMovieGeometryVector3.length(AutoMovieGeometryVector3.cross(axis, direction)) <= 16 * Number.EPSILON,
    )) return [];
    return [{ direction, ...within }];
  });
  return transferLimits.length ? { transferLimits } : {};
}

const WORLD_AXES: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];

/** Norm below which a unit direction is linearly dependent on already-wished directions. */
const DEPENDENT: number = 1e-6;

/** Orthonormal basis of directions already constrained by earlier wishes at one second. */
function basisOf(
  directions: readonly IAutoMovieVector3[],
): readonly IAutoMovieVector3[] {
  const basis: IAutoMovieVector3[] = [];
  for (const direction of directions) {
    const unit: IAutoMovieVector3 | null = orthogonalUnit(direction, basis);
    if (unit !== null) {
      basis.push(unit);
      if (basis.length === 3) break;
    }
  }
  return basis;
}

/** Unit component of `vector` orthogonal to `basis`, or `null` when it lies in their span. */
function orthogonalUnit(
  vector: IAutoMovieVector3,
  basis: readonly IAutoMovieVector3[],
): IAutoMovieVector3 | null {
  let rest: IAutoMovieVector3 = vector;
  for (const axis of basis) {
    rest = AutoMovieGeometryVector3.addScaled(
      rest,
      axis,
      -AutoMovieGeometryVector3.dot(rest, axis),
    );
  }
  const size: number = AutoMovieGeometryVector3.length(rest);
  return size > DEPENDENT
    ? AutoMovieGeometryVector3.scale(rest, 1 / size)
    : null;
}

/** Orthonormal complement of `covered` in 3D, selecting the best-conditioned world axes first. */
function openDirections(
  covered: readonly IAutoMovieVector3[],
  preferred: readonly IAutoMovieVector3[] = [],
): readonly IAutoMovieVector3[] {
  if (covered.length === 0 && preferred.length === 0) return WORLD_AXES;
  const basis: IAutoMovieVector3[] = [...basisOf(covered)];
  if (basis.length >= 3) return [];
  const open: IAutoMovieVector3[] = [];
  // An interval on a rotated axis cannot be copied to its projection.
  // Keep the declared basis wherever it lies in the remaining subspace.
  for (const axis of preferred) {
    if (basis.length === 3) break;
    if (basis.some((one) => Math.abs(AutoMovieGeometryVector3.dot(axis, one)) > 16 * Number.EPSILON)) continue;
    basis.push(axis);
    open.push(axis);
  }
  while (basis.length < 3) {
    let best: IAutoMovieVector3 | null = null;
    let bestSize: number = DEPENDENT;
    for (const axis of WORLD_AXES) {
      let rest: IAutoMovieVector3 = axis;
      for (const unit of basis) {
        rest = AutoMovieGeometryVector3.addScaled(
          rest,
          unit,
          -AutoMovieGeometryVector3.dot(rest, unit),
        );
      }
      const size: number = AutoMovieGeometryVector3.length(rest);
      if (size > bestSize) {
        bestSize = size;
        best = AutoMovieGeometryVector3.scale(rest, 1 / size);
      }
    }
    if (best === null) break;
    basis.push(best);
    open.push(best);
  }
  return open;
}
