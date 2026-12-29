import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  AutoMovieResolvedNumbers,
  IAutoMovieDirections,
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
import { findPieces } from "../pose-joining/findPieces";
import { statementInterval } from "../schedule-setting/statementInterval";
import { linkFrame } from "../staging-reporting/linkFrame";
import type { IPosedTarget } from "../target-solving/IPosedTarget";
import { approachOf } from "../target-solving/approachOf";
import type { IMassGroup } from "./IMassGroup";
import type { IMassState } from "./IMassState";
import { massAlong } from "./massAlong";
import { massAt } from "./massAt";
import { massOver } from "./massOver";
import { placeByContacts } from "./placeByContacts";
import { placesRoot } from "./placesRoot";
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
 */
export function wishMass(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { body, phases, until }: IMassGroup,
  targets: readonly IPosedTarget[],
  initial?: AutoMovieKinematicsMassMovement.IState,
  corrections: readonly IAutoMovieResolvedPieces[] = [],
  groups: readonly IMassGroup[] = [],
): IAutoMovieStagingResult<readonly IWish[]> {
  const { passes, staging, schedule } = timed;
  const { start } = phases[0]!.interval;
  const { end } = phases.at(-1)!.interval;
  const bodiesAt = (second: number): readonly number[] => phases.find(
    ({ interval }) => second <= interval.end,
  )!.bodies;
  const isInside = (second: number): boolean => start < second && second <= end;
  const wishes: IWish[] = [];
  const flights = supportFlights(timed, { body, phases });
  const fliesAt = (second: number): boolean => flights.some(
    ({ before, after }) => before.interval.end <= second && second <= after.interval.start,
  );
  const preview: boolean = targets.length === 0 && flights.length > 0;
  const coveredAt = (second: number): readonly IAutoMovieVector3[] =>
    wishes
      .filter((one) => one.second === second)
      .flatMap(({ along }) => along.map(({ direction }) => direction));

  for (const [number, wish] of staging.statements.entries()) {
    const { statement, frames, rank } = wish;
    if (statement.type !== "goal" || statement.aim.type !== "frame") continue;
    const own = frames[1]!;
    if (
      own.type !== "derived" ||
      own.rule.type !== "mass" ||
      !own.bodies.includes(body)
    )
      continue;
    if (ownersOfFrame(frames[0]!).includes(body)) continue;
    const interval = statementInterval(staging, schedule.seconds, number);
    for (const second of new Set([interval.start, interval.end])) {
      if (!isInside(second)) continue;
      const centre: IAutoMovieStagingResult<IAutoMovieVector3> = wishedCentre(
        second,
        wish,
      );
      if (!centre.success) return centre;
      const along: IAutoMovieStagingResult<IWish["along"]> = alongOf(
        second,
        wish,
        centre.value,
      );
      if (!along.success) return along;
      if (along.value.length === 0) continue;
      wishes.push({
        second,
        along: along.value,
        statement: number,
        rank,
        weight: 1,
      });
    }
  }
  for (const { second, statements, laid, knot } of targets) {
    if (!isInside(second) || !laid.some((one) => one.body === body && one.root))
      continue;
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
        !wishes.some((wish) => wish.second === second && wish.statement === number) &&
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
    let pose: IAutoMovieResolvedPose = knot.pose;
    let fixed: readonly IAutoMovieVector3[] = [];
    if (corrections.some((one) =>
      one.body === body && one.interval.start <= second && second <= one.interval.end,
    )) {
      if (statements.some((number) => holdsPlace(staging, body, number)))
        fixed = WORLD_AXES;
      else {
        const axes: IAutoMovieVector3[] = [...seated];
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
    const mass: IAutoMovieStagingResult<IMassState> = massAt(
      passes,
      staging,
      pose,
      bodiesAt(second),
    );
    if (!mass.success) return mass;
    let centre: IAutoMovieVector3 = mass.value.centre;
    if (pose !== knot.pose && fixed.length < 3) {
      const prior = massAt(passes, staging, knot.pose, bodiesAt(second));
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
    wishes.push({
      second,
      along: open.map((direction) => ({
        direction,
        place: AutoMovieGeometryVector3.dot(direction, centre),
      })),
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
  );
  if (!contacts.success) return contacts;
  for (const { second, relation, centre, open } of contacts.value) {
    // A pose that was solved for the contact has said it above.
    if (!fliesAt(second) && targets.some((one) =>
      one.second === second && one.laid.some((part) => part.body === body && part.root),
    )) continue;
    const axes: readonly IAutoMovieVector3[] = openDirections([
      ...coveredAt(second),
      ...open,
    ]);
    if (axes.length > 0)
      wishes.push({
        second,
        along: axes.map((direction) => ({ direction, place: AutoMovieGeometryVector3.dot(direction, centre) })),
        statement: relation,
        rank: staging.statements[relation]!.rank,
        weight: 1,
      });
  }
  for (const [number, wish] of staging.statements.entries()) {
    if (!placesRoot(wish, body)) continue;
    const { rank } = wish;
    const second: number = statementInterval(
      staging,
      schedule.seconds,
      number,
    ).start;
    const inFlight: boolean = fliesAt(second);
    if (!isInside(second)) continue;
    if (!preview && !inFlight && second <= until) continue;
    const basis: IAutoMovieVector3[] = [...basisOf(coveredAt(second))];
    if (basis.length >= 3) continue;
    let centre: IAutoMovieVector3;
    if (preview || inFlight) {
      const wanted = wishedCentre(second, wish);
      if (!wanted.success) return wanted;
      centre = wanted.value;
    } else {
      const mass = massOver(timed, pieces, bodiesAt(second))(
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
    for (const { direction } of along.value) {
      const unit: IAutoMovieVector3 | null = orthogonalUnit(direction, basis);
      if (unit === null) continue;
      basis.push(unit);
      fresh.push({
        direction: unit,
        place: AutoMovieGeometryVector3.dot(unit, centre),
      });
    }
    // One that states an attitude alone or only repeats covered directions wants nothing new.
    if (fresh.length > 0)
      wishes.push({ second, along: fresh, statement: number, rank, weight: 1 });
  }
  const { gravity } = staging.staging;
  const fall: number = AutoMovieGeometryVector3.length(gravity);
  const wait: number | null = waitUntil();
  if (wait !== null || (fall > 0 && flights.length > 0)) {
    const base = initial === undefined
      ? massOver(timed, pieces, bodiesAt(start))(start, "right")
      : { success: true as const, value: initial };
    if (!base.success) return base;
    if (wait !== null && AutoMovieGeometryVector3.length(base.value.velocity) === 0)
      wishes.push({ second: wait, statement: -1, rank: null, weight: 1, along: massAlong(base.value.centre) });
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
          !wishes.some((one) => one.second > second);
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
          wishes.push({ second, along: placed.value, statement: -1, rank: null, weight: 1 });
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
              wishes.push({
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

  /**
   * Until when a mass at rest stays where it is, or `null` when nothing says so.
   *
   * What asks for its first place says when the way there begins. Goals that place the root decide that, whatever
   * contact begins with them. Without one, everything that begins there and moves the body has to say it, because
   * the mass serves them all, and the earliest begin counts. The mass can only stay while the same contacts bear it.
   */
  function waitUntil(): number | null {
    const first: number = Math.min(...wishes.map(({ second }) => second));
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
    const [opening, ...others] = phases.filter(({ interval }) => interval.start < until);
    const isBorne: boolean = AutoMovieGeometryVector3.length(staging.staging.gravity) === 0 ||
      opening!.contacts.length > 0;
    return isBorne && others.every((phase) =>
      phase.bodies.join(",") === opening!.bodies.join(",") && relationsOf(phase) === relationsOf(opening!))
      ? until
      : null;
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
      const support = supportAnchor(timed, pieces, body, relation, start);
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
      const mass = massOver(timed, pieces, [body])(second, side);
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
    const mass: IAutoMovieStagingResult<IMassState> = massAt(
      passes,
      staging,
      pose.value,
      bodiesAt(second),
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
    if (!isOpen.includes(true) && !linear)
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
      value: massAlong(centre, { rotation: at.rotation, isOpen }, rate),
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
): readonly IAutoMovieVector3[] {
  if (covered.length === 0) return WORLD_AXES;
  const basis: IAutoMovieVector3[] = [...basisOf(covered)];
  if (basis.length >= 3) return [];
  const open: IAutoMovieVector3[] = [];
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
