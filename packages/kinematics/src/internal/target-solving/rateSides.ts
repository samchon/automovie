import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { activeAt } from "../frame-moving/activeAt";
import { frameMotion } from "../frame-moving/frameMotion";
import { readPose } from "../frame-moving/readPose";
import { holderLink } from "../frame-owners/holderLink";
import type { IStated } from "../joint-keeping/IStated";
import { coordinateLimits } from "../joint-keeping/coordinateLimits";
import { statedBy } from "../joint-keeping/statedBy";
import type { ITimed } from "../leg-solving/ITimed";
import { statementBodies } from "../movement-plan/statementBodies";
import { isSamePose } from "../piece-joining/isSamePose";
import { findPieces } from "../pose-joining/findPieces";
import { SETTLED } from "../pose-solve/SETTLED";
import { basesAt } from "../root-carrying/basesAt";
import { borderSpeed } from "../schedule-setting/borderSpeed";
import { countsOnSide } from "../schedule-setting/countsOnSide";
import { statementInterval } from "../schedule-setting/statementInterval";
import { holdsRootWhole } from "../solve-order/holdsRootWhole";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import { isMovedAnew } from "../span-correcting/isMovedAnew";
import { linkFrame } from "../staging-reporting/linkFrame";
import { blowsAt } from "../strike-resolving/blowsAt";
import { impactsAt } from "../strike-resolving/impactsAt";
import { strikeBodies } from "../strike-resolving/strikeBodies";
import { strikesAt } from "../strike-resolving/strikesAt";
import { waysOfRoot } from "../way-playing/waysOfRoot";
import { beforeLaunch } from "./beforeLaunch";
import { participantStatement } from "./participantStatement";
import { solidsAt } from "./solidsAt";
import { solveSecond } from "./solveSecond";
import { withoutBlows } from "./withoutBlows";

/**
 * Give a solved second a rate for each of its sides, where one rate cannot serve both.
 *
 * The pose is one: it serves what ends there and what begins there. Its rate serves both as well,
 * as long as they can agree. So a foot is set down at rest and a hand takes a moving thing at the
 * speed of that. Only where something is met or let go may the speed of a body change at once.
 * There each side is asked by itself, and the rate goes from the common one no farther than that
 * side needs: a blow arrives with its stated speed and stands behind it. One whose speed nobody states
 * comes with that of the movement below, because the thing that it strikes stops nothing before the touch.
 * Each struck body goes on with that arrival and the change that the impact makes of it. A joint of a fixed body is struck
 * as fast as the correction brings it there. What the masses gain was found before the correction.
 *
 * A contact that states the speed of its touch or of its release has it on its outer side alone.
 *
 * A rate that jumps in the movement below jumps by as much here, so a correction smooths no blow
 * that was played already. What holds before the second takes up the part of the jump that would break it.
 * Where a second rigid holder has already taken hold, its uncorrected velocity cannot give a jump to the
 * body that the two holders have just brought to one rate.
 * Likewise, a release into free space changes the reference frame, not the solved world rate.
 *
 * A base that starts or ends at the contact supplies the rate on its free side.
 * Within one base a correction that still displaces a freedom keeps its rate
 * through the contact boundary. Where it meets the base it takes the base rate.
 * Nothing is asked again where one side has no statement of its own. Two bodies that stick together
 * where they happen to touch are such a case with a jump all the same: they come with the speeds of
 * their movement, and only what holds behind the touch is asked for one speed.
 */
export function rateSides(
  timed: ITimed,
  props: {
    readonly unit: string;
    /** The movement below the correction. */
    readonly pieces: readonly IAutoMovieResolvedPieces[];
    /** What may move. */
    readonly open: readonly IAutoMovieResolvedPart.IUnknown[];
    /** Seconds that were solved before and that a statement may read. */
    readonly solved: readonly ISolvedKnot[];
    /** Active statements and the side already solved at a replayed contact. */
    readonly replay?: { readonly active: readonly number[]; readonly rated: AutoMovieCompilerSide | null };
  } & Pick<Parameters<typeof solveSecond>[1], "plan" | "locks" | "solids" | "ties" | "participants" | "framePieces">,
  knot: ISolvedKnot,
): IAutoMovieStagingResult<ISolvedKnot> {
  const { passes, staging, schedule: { seconds } } = timed;
  const { second } = knot;
  // The first and the last second have one side each.
  if (second === seconds[0] || second === seconds[1])
    return { success: true, value: knot };
  const framePieces = props.framePieces ?? findPieces.reader(props.pieces);
  const bodiesAtKnot = knot.pose.bodies.map(({ body }) => body);
  const read = (
    side: AutoMovieCompilerSide,
  ): IAutoMovieStagingResult<IAutoMovieResolvedPose> =>
    readPose({
      passes,
      staging,
      pieces: props.pieces,
      framePieces,
      bodies: bodiesAtKnot,
      second,
      side,
    });
  const below: IAutoMovieStagingResult<IAutoMovieResolvedPose> = read("left");
  if (!below.success) return below;
  const behind: IAutoMovieStagingResult<IAutoMovieResolvedPose> = read("right");
  if (!behind.success) return behind;
  const participants = props.participants && !timed.touches?.length &&
    !strikesAt(timed).has(second) ? props.participants : undefined;
  const all = props.replay?.active ?? Array.from(
    (props.plan?.active ?? activeAt)(staging, seconds, second),
  );
  // Both rate decisions and the sided solve must see the same closed group.
  const active = participants ? all.filter(participantStatement(timed, participants)) : all;
  const [left, right] = (["left", "right"] as const).map((side) =>
    active.filter((one) => countsOnSide(timed, one, second, side)),
  );
  const struck: ReadonlySet<number> = strikeBodies(timed, second);
  const ending: number[] = left!.filter((one) => !right!.includes(one));
  const starting: number[] = right!.filter((one) => !left!.includes(one));
  // A speed that is stated for the border of a contact belongs to the side on which nothing of it holds yet or any more.
  const isSpoken: boolean = active.some((one) => (["left", "right"] as const).some((
    side,
  ) =>
    (borderSpeed(staging.statements[one]!, seconds, second, side) ?? 0) !== 0));
  const differ: boolean = isSpoken ||
    (ending.length > 0 &&
    starting.length > 0);
  const meeting = (timed.touches ?? []).filter(
    ({ relation }) => relation !== -1 && statementInterval(staging, seconds, relation).start === second,
  );
  const isMet = meeting.length > 0;
  const changesHolder = (body: number): boolean => {
    if (meeting.some(({ a, b }) => body === a.body || body === b.body))
      return false;
    const holder: number = framePieces(body, second, "right")?.holder ??
      -1;
    const prior = framePieces(body, second, "left")?.holder ?? -1;
    if (prior === holder) {
      // A body staying on one continuing holder can still switch between a
      // world-led approach and bearer-relative sections in carryRoots when a
      // goal begins or ends. When nothing declared explains a jump at this
      // second and the bearer is continuous below, that velocity difference is
      // a synthetic reference-frame seam rather than an impulse.
      if (holder < 0 || struck.has(body)) return false;
      if (basesAt(staging, seconds, second).some((index) => {
        const { statement, bodies } = staging.statements[index]!;
        return statement.type === "base" && statement.root !== undefined && bodies[0] === body;
      })) return false;
      if (waysOfRoot(timed, body).some(({ interval }) =>
        interval.start <= second && second <= interval.end)) return false;
      if (timed.struck && active.some((number) =>
        timed.struck!.has(number) && staging.statements[number]!.bodies.includes(body),
      )) return false;
      if (active.some((number) => {
        const { statement, bodies } = staging.statements[number]!;
        return bodies.includes(body) && (
          statement.type === "cut" || statement.type === "lock" ||
          statement.type === "release" || statement.type === "replace" ||
          statement.type === "shape" ||
          (statement.type === "influence" && statement.law.type === "impulse")
        );
      })) return false;
      const link = holderLink(staging, body, holder);
      if (link === null || link.body < 0) return true;
      const target = [linkFrame(link.body, link.link)];
      const timeline = { ...timed, framePieces };
      const leftLink = frameMotion(timeline, props.pieces, target, second, "left");
      const rightLink = frameMotion(timeline, props.pieces, target, second, "right");
      if (!leftLink.success || !rightLink.success) return false;
      const lv = leftLink.value[0]!.velocity;
      const rv = rightLink.value[0]!.velocity;
      const { distance, angle } = staging.staging.tolerance;
      return (
        Math.abs(lv.linear.x - rv.linear.x) <= SETTLED * distance &&
        Math.abs(lv.linear.y - rv.linear.y) <= SETTLED * distance &&
        Math.abs(lv.linear.z - rv.linear.z) <= SETTLED * distance &&
        Math.abs(lv.angular.x - rv.angular.x) <= SETTLED * angle &&
        Math.abs(lv.angular.y - rv.angular.y) <= SETTLED * angle &&
        Math.abs(lv.angular.z - rv.angular.z) <= SETTLED * angle
      );
    }
    if (ending.length === 0 ||
      starting.some((number) => staging.statements[number]!.bodies.includes(body)))
      return false;
    if (holder >= 0 && (!left!.includes(holder) ||
      !holdsRootWhole(staging, staging.statements[holder]!, body))) return false;
    if (basesAt(staging, seconds, second).some((index) => {
      const { statement, bodies } = staging.statements[index]!;
      return statement.type === "base" && statement.root !== undefined && bodies[0] === body;
    })) return false;
    if (holder < 0) {
      if (!ending.includes(prior)) return false;
      const released = staging.statements[prior]!;
      const { statement } = released;
      if (statement.type !== "relation" || statement.meet !== "frames" ||
        statement.end?.speed !== undefined) return false;
      // strikeBodies includes every relation boundary, even a release with
      // no impulse. Only a resolved strike can supply a separate jump here.
      if (timed.struck && active.some((number) =>
        timed.struck!.has(number) && staging.statements[number]!.bodies.includes(body),
      )) return false;
      // A frame can carry the origin even if a bearing permits the body
      // to turn. Its release changes the basis of both world rates.
      for (const axis of ["x", "y", "z"] as const) {
        const held = statement.hold?.[axis];
        if (held !== undefined && held.type !== "held" && held.type !== "kept")
          return false;
      }
      // An authored path can supply its own jump. Only the unheld rest
      // loses the carrier's velocity solely by changing to the world frame.
      return !waysOfRoot(timed, body).some(({ interval }) =>
        interval.start <= second && second <= interval.end);
    }
    return ending.some((index) => {
      const resolved = staging.statements[index]!;
      return resolved.frames.some((frame) => frame.type === "fixed" && frame.body === body) &&
        holdsRootWhole(staging, resolved, body);
    });
  };
  const before: IAutoMovieResolvedPose = addJump(
    knot.pose,
    below.value,
    behind.value,
    changesHolder,
  );
  const rate = (
    near: IAutoMovieResolvedPose,
    side: AutoMovieCompilerSide,
    bodies: ReadonlySet<number>,
    solids?: ReturnType<typeof solidsAt>,
    at: ITimed = timed,
  ): IAutoMovieStagingResult<IAutoMovieResolvedPose> => {
    // A jump below can change the incoming rates even at the same pose.
    if (at === timed && props.replay?.rated === side && near === knot.pose)
      return { success: true, value: near };
    const one: IAutoMovieStagingResult<ISolvedKnot> = solveSecond(at, {
      ...props,
      framePieces,
      participants,
      unit: `${props.unit}/${side}`,
      second,
      near,
      stated: () => true,
      rated: side,
      ...(solids && { solids }),
    });
    return one.success
      ? { success: true, value: takeRates(near, one.value.pose, bodies) }
      : one;
  };
  const blows: readonly (readonly [number, number])[] = blowsAt(
    timed,
    active,
    second,
    props.pieces,
    knot.pose,
  );
  if (blows.length > 0) {
    const met: ReadonlySet<number> = strikeBodies(timed, second, blows.flat());
    const comes: IAutoMovieStagingResult<IAutoMovieResolvedPose> = rate(
      takeRates(before, below.value, met),
      "left",
      met,
      withoutBlows(props.solids ?? solidsAt(timed, props.pieces, []), blows),
      beforeLaunch(timed, props.pieces, active, second, knot.pose, blows),
    );
    if (!comes.success) return comes;
    // A new speed wish at the strike can ask more of a joint than its
    // drive allows. If the incoming curve already brings that chain to
    // the same pose within its limits, keep its feasible tangent together.
    // Clipping one joint alone also changes the direction of the blow.
    const incoming: IAutoMovieResolvedPose = {
      bodies: comes.value.bodies.map((one) => {
        if (!met.has(one.body) || !one.rates) return one;
        const { id, rig } = staging.bodies[one.body]!;
        const exceeds = (rate: number, coordinate: number): boolean =>
          Math.abs(rate) > (coordinateLimits(id, rig, coordinate).speed?.limit.value ?? Infinity);
        if (!one.rates.some(exceeds)) return one;
        const original = below.value.bodies.find(({ body }) => body === one.body);
        if (!original?.rates || original.rates.some(exceeds) ||
          !isSamePose(staging, { bodies: [one] }, { bodies: [original] })) return one;
        return { ...one, rates: original.rates };
      }),
    };
    // What leaves is what came and what the blow changes. The movement below was struck at its own speed, or not at all.
    const { changed } = impactsAt(timed, props.pieces, strikesAt(timed).get(second)!, incoming).value;
    const goes: IAutoMovieStagingResult<IAutoMovieResolvedPose> = rate(
      props.replay?.rated === "right"
        ? knot.pose
        : takeRates(knot.pose, setRates(addJump(incoming, behind.value, below.value, changesHolder), changed), met),
      "right",
      met,
    );
    return goes.success
      ? {
          success: true,
          value: { ...knot, pose: goes.value, before: incoming },
        }
      : goes;
  }
  if (struck.size === 0 || (!differ && !isMet)) {
    const jumped: IAutoMovieStagingResult<ISolvedKnot> = jumpUnderHolds();
    if (!jumped.success) return jumped;
    const { value: common } = jumped;
    if (struck.size === 0 || (ending.length === 0 &&
      starting.length === 0))
      return jumped;
    const releasing: boolean = ending.length > 0;
    const side: AutoMovieCompilerSide = releasing ? "right" : "left";
    const bases: readonly number[] = basesAt(staging, seconds, second).filter(
      (number) => countsOnSide(timed, number, second, side),
    );
    if (bases.length === 0) return { success: true, value: common };
    const changing: readonly number[] = (releasing ? ending : starting).filter(
      (number) => staging.statements[number]!.statement.type === "relation",
    );
    if (changing.length === 0) return { success: true, value: common };
    const mentions = (statements: readonly number[]): IStated =>
      (body, freedom) => statements.some((number) =>
        timed.reads.statements[number]!.unknowns.some((one) =>
          one.body === body && (freedom === "root" ? one.root : one.coordinates.includes(freedom)),
        ),
      );
    const contact: IStated = mentions(changing);
    const held: IStated = mentions(releasing ? right! : left!);
    const stated: IStated = statedBy(staging, bases);
    // Two bases may meet at the same pose without sharing a correction.
    const continuing: readonly number[] = bases.filter((number) =>
      countsOnSide(timed, number, second, releasing ? "left" : "right"),
    );
    const across: IStated = continuing.length === bases.length
      ? stated
      : statedBy(staging, continuing);
    const free: IStated = (body, freedom) =>
      stated(body, freedom) && contact(body, freedom) && !held(body, freedom);
    const comes: IAutoMovieResolvedPose = common.before ?? common.pose;
    const pose: IAutoMovieResolvedPose = releasing ? common.pose : comes;
    const base: IAutoMovieResolvedPose = releasing ? behind.value : below.value;
    let changed: boolean = false;
    const bodies = pose.bodies.map((one): IAutoMovieResolvedPose.IBody => {
      const { body } = one;
      if (!struck.has(body)) return one;
      const open = props.open.find((entry) => entry.body === body);
      const other = base.bodies.find((entry) => entry.body === body);
      if (open === undefined || other === undefined) return one;
      const root: boolean = open.root && free(body, "root") &&
        (!across(body, "root") || sameRoot(one, other));
      let rates: Float64Array | null = null;
      if (one.rates && other.rates)
        for (const coordinate of open.coordinates)
          if (
            free(body, coordinate) &&
            (!across(body, coordinate) || one.values[coordinate] === other.values[coordinate])
          ) {
            rates ??= one.rates.slice();
            rates[coordinate] = other.rates[coordinate]!;
          }
      if (!root && rates === null) return one;
      changed = true;
      return { ...one, velocity: root ? other.velocity : one.velocity, rates: rates ?? one.rates };
    });
    return {
      success: true,
      value: !changed
        ? common
        : releasing
          ? { ...common, before: comes, pose: { bodies } }
          : { ...common, before: { bodies } },
    };
  }

  const arrives: IAutoMovieStagingResult<IAutoMovieResolvedPose> = differ
    ? rate(before, "left", struck)
    : { success: true, value: takeRates(knot.pose, below.value, struck) };
  if (!arrives.success) return arrives;
  const leaves: IAutoMovieStagingResult<IAutoMovieResolvedPose> = rate(
    knot.pose,
    "right",
    struck,
  );
  if (!leaves.success) return leaves;
  return {
    success: true,
    value: { ...knot, pose: leaves.value, before: arrives.value },
  };

  /**
   * Put the jump of the movement below into the common rates, so that what holds before the second still does.
   *
   * The common rates serve the holds without that jump. Under a hold a joint cannot take it alone, so the left
   * side is asked once more. What the correction then adds there goes on behind a hold that ends.
   */
  function jumpUnderHolds(): IAutoMovieStagingResult<ISolvedKnot> {
    if (before === knot.pose) return { success: true, value: knot };
    // The pose can include a whole cast. Only a jump on an open body or
    // one its statements read can change the rates of this correction.
    const moves = (body: number): boolean => isMovedAnew(staging, knot.pose, before, body);
    if (!props.open.some(({ body }) => moves(body))) {
      const read = new Set<number>();
      for (const part of knot.asked)
        for (const number of part.statements)
          for (const body of statementBodies(staging.statements[number]!, timed.reads.statements[number]!))
            read.add(body);
      if (![...read].some(moves)) return { success: true, value: knot };
    }
    const asks = (numbers: readonly number[]): boolean => numbers.some(
      (one) => staging.statements[one]!.rank !== null,
    );
    if (!asks(left!)) return { success: true, value: { ...knot, before } };
    const all: ReadonlySet<number> = new Set(
      knot.pose.bodies.map(({ body }) => body),
    );
    const comes: IAutoMovieStagingResult<IAutoMovieResolvedPose> = rate(
      before,
      "left",
      all,
    );
    if (!comes.success) return comes;
    if (ending.length === 0 || starting.length > 0)
      return { success: true, value: { ...knot, before: comes.value } };
    const on: IAutoMovieResolvedPose = addJump(
      comes.value,
      behind.value!,
      below.value!,
      changesHolder,
    );
    const goes: IAutoMovieStagingResult<IAutoMovieResolvedPose> = asks(right!)
      ? rate(on, "right", all)
      : { success: true, value: on };
    return goes.success
      ? {
          success: true,
          value: { ...knot, pose: goes.value, before: comes.value },
        }
      : goes;
  }
}

/** A root needs no correction at the base pose. Opposite quaternions give the same turn. */
function sameRoot(
  a: IAutoMovieResolvedPose.IBody,
  b: IAutoMovieResolvedPose.IBody,
): boolean {
  if (!AutoMovieGeometryVector3.equals(a.root.position, b.root.position))
    return false;
  const one = a.root.rotation;
  const other = b.root.rotation;
  return (
    (one.w === other.w && AutoMovieGeometryVector3.equals(one, other)) ||
    (one.w === -other.w &&
      one.x === -other.x &&
      one.y === -other.y &&
      one.z === -other.z)
  );
}

/** A pose with the rates that it has before the second, when the movement below changes its own there. */
function addJump(
  pose: IAutoMovieResolvedPose,
  left: IAutoMovieResolvedPose,
  right: IAutoMovieResolvedPose,
  changesHolder: (body: number) => boolean,
): IAutoMovieResolvedPose {
  let jumps: boolean = false;
  const bodies: readonly IAutoMovieResolvedPose.IBody[] = pose.bodies.map((
    one,
  ): IAutoMovieResolvedPose.IBody => {
    const [from, to] = [left, right].map(({ bodies: all }) => all.find((
      { body },
    ) => body === one.body));
    if (
      !from?.rates || !to?.rates || !one.rates || !from.velocity || !to.velocity || !one.velocity
    )
      return one;
    const rates: Float64Array = one.rates.map((rate, coordinate) => rate + (from.rates![coordinate]! - to.rates![coordinate]!));
    const linear = AutoMovieGeometryVector3.subtract(from.velocity.linear, to.velocity.linear);
    const angular = AutoMovieGeometryVector3.subtract(from.velocity.angular, to.velocity.angular);
    const keepsRoot: boolean = [linear, angular].every(({ x, y, z }) => x === 0 && y === 0 && z === 0) ||
      changesHolder(one.body);
    if (
      keepsRoot && rates.every((rate, coordinate) => rate === one.rates![coordinate])
    )
      return one;
    jumps = true;
    return {
      ...one, rates,
      velocity: keepsRoot ? one.velocity : {
        linear: AutoMovieGeometryVector3.add(one.velocity.linear, linear),
        angular: AutoMovieGeometryVector3.add(one.velocity.angular, angular),
      },
    };
  });
  return jumps ? { bodies } : pose;
}

/** A pose with other rates of some coordinates, by body and coordinate. */
function setRates(
  pose: IAutoMovieResolvedPose,
  changed: ReadonlyMap<number, ReadonlyMap<number, number>>,
): IAutoMovieResolvedPose {
  if (changed.size === 0) return pose;
  return {
    bodies: pose.bodies.map((one): IAutoMovieResolvedPose.IBody => {
      const own: ReadonlyMap<number, number> | undefined = changed.get(one.body);
      return own === undefined || one.rates === null
        ? one
        : { ...one, rates: one.rates.map((rate, coordinate) => own.get(coordinate) ?? rate) };
    }),
  };
}

/** The same places with the rates that some bodies have in another pose. */
function takeRates(
  pose: IAutoMovieResolvedPose,
  rated: IAutoMovieResolvedPose,
  struck: ReadonlySet<number>,
): IAutoMovieResolvedPose {
  return {
    bodies: pose.bodies.map((one): IAutoMovieResolvedPose.IBody => {
      const other: IAutoMovieResolvedPose.IBody | undefined = struck.has(
        one.body,
      )
        ? rated.bodies.find(({ body }) => body === one.body)
        : undefined;
      return other === undefined
        ? one
        : { ...one, velocity: other.velocity, rates: other.rates };
    }),
  };
}
