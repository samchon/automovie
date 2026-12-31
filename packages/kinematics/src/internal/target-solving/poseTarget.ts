import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { holdOf } from "../contact-resting/holdOf";
import { sumAdded } from "../frame-adding/sumAdded";
import type { prepareActivity } from "../frame-moving/prepareActivity";
import { readPose } from "../frame-moving/readPose";
import type { IStated } from "../joint-keeping/IStated";
import { freedBy } from "../joint-keeping/freedBy";
import { statedBy } from "../joint-keeping/statedBy";
import { statedUntil } from "../joint-keeping/statedUntil";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import { isSamePose } from "../piece-joining/isSamePose";
import { basesAt } from "../root-carrying/basesAt";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import { sharesUnknown } from "../span-correcting/sharesUnknown";
import { bodiesOfStatement } from "../staging-opening/bodiesOfStatement";
import { nameSecond } from "../staging-opening/nameSecond";
import type { IPosedTarget } from "./IPosedTarget";
import type { IStartOf } from "./IStartOf";
import type { ITarget } from "./ITarget";
import { approachOf } from "./approachOf";
import { heldDepartures } from "./heldDepartures";
import { isGoalMet } from "./isGoalMet";
import { lastPosture } from "./lastPosture";
import { nearTarget } from "./nearTarget";
import { overTarget } from "./overTarget";
import { partLeaders } from "./partLeaders";
import { prepareMovement } from "./prepareMovement";
import { preparePostures } from "./preparePostures";
import { repeatAnswer } from "./repeatAnswer";
import { solveSecond } from "./solveSecond";
import { turnGoals } from "./turnGoals";
import { wishesAt } from "./wishesAt";

/**
 * Solve the pose of one target, or answer `null` when nothing of it is open.
 *
 * What an inner point already does between two targets of its own stays as it is. Only when
 * the outer one misses with that is it asked once more with everything open, from the pose
 * that missed. The inner point then goes through this pose as well.
 *
 * Where the mass has moved a root the joints under it are solved first, and then all of it goes on from
 * the pose that they have found. Begun at their rest, they would pull the root back to where they rest.
 * Such a root begins at what is wished of it, because the mass has only come near its place and knows no turn.
 * What no wish names stays as it is, and the root goes on from there only as far as the joints alone cannot
 * meet everything. So a body that crouches bends its hips and does not lie back to spare them.
 * Joints that miss a statement have folded for nothing, so the open root then begins where they began. Where they
 * meet all of them and only the balance or another limit is missed, the pose is right but for what the root alone
 * can give, and it goes on from there as well.
 *
 * What is added to a freedom that the solve began at its rest or at a wished value is not in the
 * answer. So the answer is solved once more with it on top, and without a pull to the rest. The rows
 * take back what would move a contact or a wish, and the rest of the addition stays.
 *
 * At a held end with no pose of its own, start near the adjoining posture. Otherwise an
 * unconstrained joint can go all the way back to rest while its end is still held, making
 * the mass accelerate just before the movement stops or just after it starts.
 *
 * The whole turns that a goal states come last. They move no frame, so the pose stays solved.
 *
 * @param movement The movement with the ways of all targets of the passes before.
 * @param posed Those targets.
 * @param solved Every pose that is known, with those of the same pass, for what a statement
 *   reads at another second.
 * @param masses What the contacts bear at this second, and where the masses have to be.
 * @param answered Those targets with the ones of the same pass, for how each of them began.
 * @param prepared What the solves read of `movement`, for all targets that are posed on the same pieces.
 * @param moved Bodies whose root stands in `movement` where the mass has moved it.
 * @param earlier What the steps before this one have solved, for a hold that goes on from them.
 * @param postures The lookup shared by this rank, including answers appended as it advances.
 */
export function poseTarget(
  timed: ITimed,
  { pieces, added, led = [], placed: present = pieces, participants }: ITargetMovement,
  target: ITarget,
  posed: readonly IPosedTarget[],
  solved: readonly ISolvedKnot[],
  masses: readonly AutoMovieKinematicsPoseSolve.IMassPlace[],
  answered: readonly IPosedTarget[] = posed,
  prepared: ReturnType<typeof prepareMovement> = prepareMovement(
    timed,
    { pieces },
    target.second,
  ),
  moved: ReadonlySet<number> = new Set(),
  earlier: readonly ISolvedKnot[] = [],
  postures: ReturnType<typeof preparePostures> = preparePostures(timed.staging, posed, earlier, solved, answered),
): IAutoMovieStagingResult<IPosedTarget | null> {
  const { staging, schedule } = timed;
  const { second, statements, open } = target;
  // A diagnostic can accompany a usable pose. Keep the pose for the
  // movement, but never let a later target silently reuse that answer.
  let reported = false;
  const { tell } = timed.passes;
  timed = { ...timed, passes: { ...timed.passes, tell: (...args) => {
    reported = true;
    tell(...args);
  } } };
  const history = postures(second);
  const readAt = (at: number, curves: IMovement["pieces"]) => readPose({
    passes: timed.passes,
    staging,
    pieces: curves,
    bodies: participants ?? staging.bodies.keys(),
    second: at,
    side: at === schedule.seconds[0] ? "right" : "left",
  });
  // The standing trial and each retry start from the same curves, with separate joint vectors.
  let departure: ReturnType<typeof readPose> | undefined;
  const read = () => {
    departure ??= readAt(second, present);
    return departure;
  };
  const unit: string = `${staging.staging.id}/${nameSecond(timed, second)}/target`;
  const stated: IStated = statedBy(
    staging,
    basesAt(staging, schedule.seconds, second),
  );
  const written: IStated = statedUntil(timed, second);
  const activity = prepared.plan.activity(staging, schedule.seconds);
  const presentStatements: Int32Array = activity.at(second);
  const wishes: ReturnType<typeof wishesAt> = wishesAt(
    staging,
    schedule.seconds,
    second,
    activity,
    presentStatements,
  );
  const preferred: ReadonlyMap<number, ReadonlyMap<number, IBegin>> = heldPosture(
    timed,
    { pieces, added, led, placed: present },
    target,
    written,
    wishes,
    activity,
    presentStatements,
    solved,
    history,
    read,
  );
  const starts: IStartOf = (body, freedom) => (written(body, freedom)
    ? "given"
    : ((freedom === "root" ? undefined : preferred.get(body)?.get(freedom)?.from) ?? "rest"));
  const known: IStated = (body, freedom) => starts(body, freedom) !== "rest";
  const stood: ReturnType<typeof lastPosture> = lastPosture(
    second,
    open,
    (body, coordinate) => known(body, coordinate) || wishes.value(body, coordinate) !== null,
    history.previous(open),
    (body, coordinate, at) => sumAdded(added, body, at, "left")?.values[coordinate] ?? 0,
  );
  // The start of these comes from the movement as it is played, so what is added there is in it.
  const carried: IStated = (body, freedom) =>
    freedom === "root" ||
    stated(body, freedom) ||
    starts(body, freedom) === "movement" ||
    (written(body, freedom) &&
      wishes.value(body, freedom) === null);
  const free: readonly IAutoMovieResolvedPart.IUnknown[] = open.map((unknown) => ({
    ...unknown,
    coordinates: unknown.coordinates.filter((coordinate) => history.free(unknown.body, coordinate)),
  }));

  const adjacent = adjoiningPosture(timed, { ...target, open: free }, activity);
  // A knot for a different limb also contains this body's unsolved coordinates.
  const candidate = adjacent && history.solvedAt(adjacent.second);
  const there = adjacent && candidate && adjacent.holds.every(({ number, body, coordinates }) =>
    candidate.asked.some((part) => part.statements.includes(number) &&
      part.unknowns.some((one) => one.body === body &&
        one.coordinates.some((axis) => coordinates.includes(axis))))) ? candidate : undefined;
  let reference: ISolvedKnot | undefined = there;
  if (adjacent !== null && reference === undefined) {
    const bases = basesAt(staging, schedule.seconds, adjacent.second);
    const freed = freedBy(staging, bases);
    const writtenThere = statedUntil(timed, adjacent.second);
    const movable = free.map((one) => ({
      ...one,
      coordinates: one.coordinates.filter((axis) => freed(one.body, axis)),
    }));
    const begins: ReturnType<typeof nearTarget> = nearTarget(
      timed,
      pieces,
      { ...target, second: adjacent.second, open: movable },
      statedBy(staging, bases),
      writtenThere,
      solved,
      pieces,
      { before: history.before, wishes: adjacent.wishes, read: () => readAt(adjacent.second, pieces) },
    );
    if (!begins.success) return begins;
    const preview: ReturnType<typeof solveSecond> = solveSecond(timed, {
      ...prepared,
      participants,
      unit: `${unit}/adjoining`,
      second: adjacent.second,
      present: adjacent.present,
      pieces,
      open: movable,
      stated: writtenThere,
      solved,
      solvedAt: history.solvedAt,
      needed: statements,
      near: begins.value,
      masses,
    });
    if (!preview.success) return preview;
    reference = preview.value;
  }
  const posture: IAutoMovieResolvedPose | undefined = reference?.pose;

  const active: readonly number[] = Array.from(presentStatements);
  const standing: ReadonlySet<number> = new Set(
    open.flatMap(({ body, root, coordinates }) =>
      root && (moved.has(body) || (
        coordinates.length > 0 && target.roots.includes(body) &&
        !stated(body, "root") && standsForReach(timed, body, second, active, masses, written, open)
      )) ? [body] : [],
    ),
  );
  const isStanding: boolean = standing.size > 0;
  // Opening the root, widening a chain or applying an addition can
  // disturb the very supports that decided the first joint-only pose.
  const needed: readonly number[] = isStanding
    ? [...new Set([...statements, ...active.filter((number) =>
        staging.statements[number]!.statement.type === "relation" &&
        timed.reads.statements[number]!.unknowns.some(({ body, root }) => root && standing.has(body)))])]
    : statements;

  const solve = (
    unknowns: readonly IAutoMovieResolvedPart.IUnknown[],
    missed: ISolvedKnot | null,
  ): IAutoMovieStagingResult<ICounted> => {
    const near: ReturnType<typeof nearTarget> = nearTarget(
      timed,
      pieces,
      // A root that stands where its mass has moved it still starts at what is wished of it.
      { ...target, open: unknowns, roots: target.roots.filter((body) => standing.has(body) || unknowns.some((
        one,
      ) => one.body === body && one.root)) },
      stated,
      known,
      solved,
      present,
      { before: history.before, read, wishes },
    );
    if (!near.success) return near;
    // nearTarget owns a fresh vector for each body. Leave joints already laid by other targets alone.
    for (const { body, coordinates } of unknowns) {
      const held: ReadonlyMap<number, IBegin> | undefined = preferred.get(body);
      if (held === undefined) continue;
      const values: Float64Array | undefined = near.value.bodies.find(
        (one) => one.body === body,
      )?.values;
      if (values === undefined) continue;
      for (const coordinate of coordinates) {
        const begin: IBegin | undefined = held.get(coordinate);
        if (begin !== undefined) values[coordinate] = begin.value;
      }
    }
    const seed: IAutoMovieResolvedPose = posture === undefined ? near.value : {
      bodies: near.value.bodies.map((one) => {
        const chain = adjacent?.chains.get(one.body);
        if (!chain) return one;
        const other = posture.bodies.find(({ body }) => body === one.body);
        if (other === undefined) return one;
        // A solved pose contains what is added at its second, and the preview above does not.
        const sum: ReturnType<typeof sumAdded> = there === undefined ? null : sumAdded(added, one.body, there.second, "left");
        return {
          ...one,
          values: one.values.map((value, coordinate) =>
            !chain.has(coordinate) || known(one.body, coordinate) || wishes.value(one.body, coordinate) !== null
              ? value : other.values[coordinate]! - (carried(one.body, coordinate) ? 0 : (sum?.values[coordinate] ?? 0)),
          ),
        };
      }),
    };
    const found: IAutoMovieStagingResult<ISolvedKnot> = solveSecond(timed, {
      ...prepared,
      participants,
      unit,
      second,
      present: presentStatements,
      pieces,
      open: unknowns,
      stated: adjacent === null ? known : (body, freedom) => known(body, freedom) ||
        (freedom !== "root" && adjacent.chains.get(body)?.has(freedom) === true),
      solved,
      solvedAt: history.solvedAt,
      needed,
      near: seed,
      masses,
      ...(missed === null
        ? { repeats: (part, near, solids, kept) => repeatAnswer(
            timed, { pieces, part, second, near, starts, solids, kept }, history.answers, prepared.sameCosts, prepared.plan.repeatReader,
          ), stood }
        : { guess: missed.pose }),
    });
    return found.success
      ? {
          success: true,
          value: { knot: found.value, near: seed, starts },
        }
      : found;
  };
  /** Go on from a pose that was found. Its joints are no longer drawn to their rest. */
  const solveOn = (
    unknowns: readonly IAutoMovieResolvedPart.IUnknown[],
    name: string,
    near: IAutoMovieResolvedPose,
  ): IAutoMovieStagingResult<ICounted> => {
    const found: IAutoMovieStagingResult<ISolvedKnot> = solveSecond(timed, {
      ...prepared,
      participants,
      unit: name,
      second,
      pieces,
      open: unknowns,
      stated: () => true,
      solved,
      solvedAt: history.solvedAt,
      needed,
      present: presentStatements,
      near,
      masses,
    });
    return found.success
      ? {
          success: true,
          value: {
            knot: found.value,
            near,
            starts: (body, freedom) => (starts(body, freedom) === "movement"
              ? "movement"
              : "given"),
          },
        }
      : found;
  };
  let asked: readonly IAutoMovieResolvedPart.IUnknown[] = free;
  let answer: IAutoMovieStagingResult<ICounted> = solve(
    isStanding ? free.map((one) => (standing.has(one.body) ? { ...one, root: false } : one)) : free,
    null,
  );
  if (!answer.success) return answer;
  if (isStanding) {
    const { knot, near }: ICounted = answer.value;
    answer = isMissed(knot, needed) ? solve(free, null) : solveOn(free, `${unit}/root`, knot.pose);
    if (!answer.success) return answer;
    answer = { success: true, value: { ...answer.value, near } };
  }
  const isWhole: boolean = free.every(
    ({ coordinates }, index) => coordinates.length === open[index]!.coordinates.length,
  );
  /** Whether a statement of which nothing was open there is met by the pose all the same. */
  const isMetThere = (
    statement: number,
    { asked: solvedParts, pose }: ISolvedKnot,
  ): boolean =>
    solvedParts.some((part) => part.statements.includes(statement)) ||
      isGoalMet(timed, pieces, statement, pose, second);
  if (
    !isWhole &&
    (isMissed(answer.value.knot, needed) ||
    !statements.every((
    one,
  ) => isMetThere(one, answer.value!.knot)))
  ) {
    const { knot: missed } = answer.value;
    asked = open;
    answer =
      isStanding ? solveOn(open, `${unit}/open`, missed.pose) : solve(open, missed);
    if (!answer.success) return answer;
  }
  let { value: last }: { readonly value: ICounted } = answer;
  const over: IAutoMovieResolvedPose | null = overTarget({
    added,
    knot: last.knot,
    open: asked,
    carried,
  });
  if (over !== null) {
    const summed: IAutoMovieStagingResult<ICounted> = solveOn(
      asked,
      `${unit}/over`,
      over,
    );
    if (!summed.success) return summed;
    last = summed.value;
  }
  const turned: IAutoMovieResolvedPose = turnGoals(
    timed,
    { pieces },
    {
      second,
      statements,
      open: asked.map((one) => ({
        ...one,
        coordinates: one.coordinates.filter(
          (coordinate) => !stated(one.body, coordinate),
        ),
      })),
    },
    solved,
    last.knot.pose,
    history.solvedAt,
  );
  if (turned !== last.knot.pose)
    last =
      { ...last, knot: { ...last.knot, pose: turned }, near: turnAlong(last.near, last.knot.pose, turned) };

  // A shared approach leads the changes needed to meet its statement.
  // Keeping the pose of a free base coordinate also keeps its way and its pace there.
  // The coordinate's own approach still decides its timing.
  const approached: readonly IAutoMovieResolvedPart.IUnknown[] = statements.flatMap((
    number,
  ) => {
    const resolved = staging.statements[number]!;
    const approach = approachOf(resolved);
    if (
      approach === null || statementInterval(staging, schedule.seconds, number).start !== second
    )
      return [];
    const { may } = timed.reads.statements[number]!;
    const from: IAutoMovieResolvedPose = { bodies: last.near.bodies.filter((
      { body },
    ) => may.some((
      one,
    ) => one.body === body)) };
    // A small turn at a long link can still correct a miss at its tip. Keep
    // the base in that case only if it met the wish before the solve.
    let changed: boolean | undefined;
    const needsChange = (): boolean => {
      changed ??= resolved.statement.type === "relation" ||
        !isSamePose(staging, from, last.knot.pose) || !isGoalMet(timed, pieces, number, last.near, second);
      return changed;
    };
    return may.map((one) => {
      const before = from.bodies.find(({ body }) => body === one.body);
      const after = last.knot.pose.bodies.find(({ body }) => body === one.body);
      return {
        ...one,
        coordinates: one.coordinates.filter((coordinate) =>
          (after?.rates?.[coordinate] ?? 0) !== 0 ||
          approach.own.some((own) => own.body === one.body && own.coordinates.includes(coordinate)) ||
          (before?.values[coordinate] !== after?.values[coordinate] && stated(one.body, coordinate) && needsChange()),
        ),
      };
    });
  });
  const { asked: solvedParts, carried: placed = [] } = last.knot;
  const leaders: ReturnType<typeof partLeaders> = partLeaders(
    staging,
    solvedParts,
    placed,
    statements,
  );
  // Keep the base keys before a release, but let the carrier arrive at
  // the speed required by the flight even when the base already met its pose.
  const departing = open.some(({ body, coordinates }) =>
    coordinates.some((coordinate) => stated(body, coordinate)))
    ? heldDepartures(timed, pieces, target, last.knot.pose)
    : [];
  const laid: readonly IAutoMovieResolvedPart.IUnknown[] = [
    ...solvedParts.flatMap(({ unknowns }, index) => (leaders[index]!.length > 0 ? unknowns : [])),
    ...placed.flatMap(({ body, statement }) => (statements.includes(statement) ? [{ body, root: true, coordinates: new Int32Array(0) }] : [])),
  ]
    .map(({ body, root, coordinates }) => ({
      body,
      root: root && target.roots.includes(body),
      coordinates: coordinates.filter((coordinate) => !stated(body, coordinate) ||
        departing.some(({ carrier, relation }) => carrier === body &&
          timed.reads.statements[relation]!.may.some((use) =>
            use.body === body && use.coordinates.includes(coordinate))) ||
        approached.some((one) => one.body === body && one.coordinates.includes(coordinate))),
    }))
    .filter(({ root, coordinates }) => root || coordinates.length > 0);
  return {
    success: true,
    value: laid.length === 0 ? null : { ...target, ...last, laid, ...(reported ? { reported: true as const } : {}) },
  };
}

/**
 * Keep the same joint-first start when an unchanged support continues past
 * the reach. At a support change the mass preview already does this. Between
 * changes the preview gives only the borders, and the limbs can still reach
 * before the root has to move. The full solve checks the pose either way.
 */
function standsForReach(
  { staging, schedule, reads }: ITimed,
  body: number,
  second: number,
  active: readonly number[],
  masses: readonly AutoMovieKinematicsPoseSolve.IMassPlace[],
  written: IStated,
  open: readonly IAutoMovieResolvedPart.IUnknown[],
): boolean {
  const source = staging.bodies[body]!;
  if (source.fixed || source.start === null) return false;
  let supported = false;
  for (const mass of masses) {
    if (!mass.bodies.includes(body)) continue;
    if (mass.bodies.length !== 1 || mass.velocity !== null ||
      mass.centre.some((value) => value !== null)) return false;
    if (mass.edges.length) supported = true;
  }
  let planted = false;
  let reaches = false;
  for (const number of active) {
    const resolved = staging.statements[number]!;
    if (!bodiesOfStatement(staging.statements, resolved).includes(body)) continue;
    const { frames, statement } = resolved;
    const [a, b] = frames;
    if (a?.type !== "fixed" || b?.type !== "fixed") return false;
    const [own, other] = a.body === body ? [a, b] : [b, a];
    if (own.body !== body || own.link <= 0) return false;
    if (other.body >= 0) {
      // A fixed root can still ride a carrier or be moved explicitly.
      const base = staging.bodies[other.body]!;
      if (!base.fixed || other.link !== 0 ||
        base.start?.in.type !== "fixed" || base.start.in.body >= 0 ||
        written(other.body, "root") ||
        open.some((one) => one.body === other.body && one.root)) return false;
    }
    if (statement.type === "relation" && statement.meet === "frames") {
      // A limb can already be pinned to a stationary frame before a
      // support polygon is available. A kept direction only starts to
      // constrain it after the pose from which that direction was read.
      const hold = holdOf(staging, number);
      const { start } = statementInterval(staging, schedule.seconds, number);
      const pinned = start < second &&
        Object.values(hold).every((one) => one === undefined || one.type === "kept" ||
          (one.type === "held" && typeof one.value === "number")) &&
        reads.statements[number]!.values.every(({ moment }) => schedule.seconds[moment]! < second);
      if (supported || pinned) planted = true;
    } else if (statement.type === "goal" && statement.aim.type === "frame" &&
      statement.aim.velocity === undefined && statement.roots === undefined && b.body === body)
      reaches = true;
    else return false;
  }
  return planted && reaches;
}

/** The movement and, for the target second alone, the roots that earlier targets placed. */
type ITargetMovement = Pick<IMovement, "pieces" | "added"> & Partial<Pick<IMovement, "led">> & {
  readonly placed?: IMovement["pieces"];
  readonly participants?: Int32Array | undefined;
};

/** A solved pose with what its departure was counted from. */
type ICounted = Pick<IPosedTarget, "knot" | "near" | "starts">;

/** Where a coordinate begins instead of at its rest. */
interface IBegin {
  /** Its value. */
  readonly value: number;

  /** What gave it. The value of the movement contains what is added there, and a given one does not. */
  readonly from: "given" | "movement";
}

/**
 * Continue a held chain from its last solved posture as long as the same relations hold it.
 * Relations solved together also decide what one of them leaves open, and that lasts no
 * longer than all of them do. Within a hold, a coordinate
 * wish at either end gives a starting value when the ends agree. Neither adds a constraint.
 * What is added at that other moment is no part of the start, because each moment gets its own addition.
 *
 * Where only wishes ask something of a coordinate and all of them hold already, it starts where it is.
 * Where an earlier target answered the same wishes and nothing that they read has moved, it starts as
 * that one did. The question is then the same, and so is its answer.
 *
 * @param solved What this step has solved.
 * @param known That behind what the steps before it have solved. A hold goes on over the border of a step.
 * @returns Each coordinate that does not begin at its rest, by its body.
 */
function heldPosture(
  timed: ITimed,
  { pieces, added, led = [], placed: present = pieces }: ITargetMovement,
  target: ITarget,
  written: IStated,
  here: ReturnType<typeof wishesAt>,
  activity: ReturnType<typeof prepareActivity>,
  active: Int32Array,
  solved: readonly ISolvedKnot[],
  known: ReturnType<ReturnType<typeof preparePostures>>,
  read: () => ReturnType<typeof readPose>,
): ReadonlyMap<number, ReadonlyMap<number, IBegin>> {
  const { staging, schedule: { seconds }, reads } = timed;
  const { second, open } = target;
  const result: Map<number, Map<number, IBegin>> = new Map();
  let there: ReturnType<typeof nearTarget> | undefined;
  let asking: Map<number, Map<number, number[]>> | undefined;
  const held: Map<number, boolean> = new Map();
  const ends: Map<number, ReturnType<typeof wishesAt>> = new Map();
  const shares: Map<IAutoMovieResolvedPart, boolean> = new Map();
  const answers: Map<IAutoMovieResolvedPart, boolean> = new Map();
  /**
   * Whether a relation that decided a part is over, or another one that holds now reads an unknown of it.
   * One that begins now or was met behind that solve finds the part where it stands, so it leaves the part its posture.
   */
  const isShared = (
    { part, knot }: { readonly part: IAutoMovieResolvedPart; readonly knot: ISolvedKnot },
  ): boolean => {
    let shared: boolean | undefined = shares.get(part);
    if (shared === undefined) {
      shared = part.statements.some((index) => {
        if (staging.statements[index]?.statement.type !== "relation") return false;
        const { start, end } = statementInterval(staging, seconds, index);
        return start > second || second > end;
      }) || active.some((index) => {
        if (staging.statements[index]!.statement.type !== "relation" || part.statements.includes(index))
          return false;
        return statementInterval(staging, seconds, index).start < second &&
          sharesUnknown(reads.statements[index]!.unknowns, part.unknowns) &&
          !known.metSince(index, knot.second);
      });
      shares.set(part, shared);
    }
    return shared;
  };
  for (const { body, coordinates } of open) {
    const { start: initial, from, rig } = staging.bodies[body]!;
    for (const coordinate of coordinates) {
      if (
        written(body, coordinate) ||
        here.value(body, coordinate) !== null
      )
        continue;
      let hint: number | null = null;
      let wished: number | null = null;
      let conflict: boolean = false;
      let prior: { readonly knot: ISolvedKnot; readonly part: IAutoMovieResolvedPart } | undefined;
      let entering: boolean = false;
      let continuing: boolean = false;
      const { rest } = rig.coordinates[coordinate]!;
      // A body stands at its declared start in its first second, whatever is asked of it there.
      if (
        initial &&
        seconds[from] === second &&
        initial.values[coordinate] !== rest
      ) {
        prefer(body, coordinate, {
          value: initial.values[coordinate]!,
          from: "given",
        });
        continue;
      }
      for (const index of reads.bodies[body]!.coordinates[coordinate]!) {
        const { statement } = staging.statements[index]!;
        if (statement.type !== "relation") continue;
        const { start, end } = statementInterval(staging, seconds, index);
        if (start > second || end < second || start === end ||
          !reads.statements[index]!.may.some((one) => one.body === body && one.coordinates.includes(coordinate)))
          continue;
        // Only an actual solve of this chain in this hold can carry its posture forward.
        // An unrelated knot can contain the same body at its unsolved rest.
        if (start === second) entering = true;
        // A leading root may already have bent its chain to hold this contact. An
        // authored opening by itself is no preference throughout the hold.
        else if (!continuing && led.some((one) => one.body === body &&
          one.interval.start <= second && second <= one.interval.end)) continuing =
            true;
        const last = known.latest(body, coordinate, index);
        if (last && last.knot.second >= start && (!prior || last.knot.second > prior.knot.second))
          prior = last;
        for (const at of [start, end]) {
          if (at === second) continue;
          let wishes: ReturnType<typeof wishesAt> | undefined = ends.get(
            at,
          );
          if (wishes === undefined) {
            wishes = wishesAt(staging, seconds, at, activity);
            ends.set(at, wishes);
          }
          const value: number | null = wishes.value(body, coordinate);
          if (value === null) continue;
          if (wished !== null && wished !== value) conflict = true;
          wished = value;
          hint = value - addedAt(body, coordinate, at);
        }
      }
      if (conflict) continue;
      if (hint === null && prior && !isShared(prior)) {
        const value: number | undefined = prior.knot.pose.bodies.find(
          (one: IAutoMovieResolvedPose.IBody): boolean => one.body === body,
        )?.values[coordinate];
        if (value !== undefined)
          hint = value - addedAt(body, coordinate, prior.knot.second);
      }
      // Before the first solve of a hold the movement itself can already be folded.
      // Starting a straight chain at rest would lose which side of the joint it came from.
      // A fold decided by a different, finished hold must never stand in for this one.
      const first: boolean = hint === null && prior === undefined && (entering ||
        continuing) &&
        !known.latest(body, coordinate);
      if (first && entering && initial && initial.values[coordinate] !== rest)
        hint = initial.values[coordinate]!;
      const stands: number | null = hint === null
        ? standing(body, coordinate, rest, first && continuing)
        : null;
      if (hint !== null)
        prefer(body, coordinate, { value: hint, from: "given" });
      else if (stands !== null)
        prefer(body, coordinate, { value: stands, from: "movement" });
    }
  }
  return result;

  function prefer(body: number, coordinate: number, begin: IBegin): void {
    const own: Map<number, IBegin> = result.get(body) ??
      new Map<number, IBegin>();
    own.set(coordinate, begin);
    result.set(body, own);
  }

  function addedAt(body: number, coordinate: number, at: number): number {
    return sumAdded(added, body, at, "left")?.values[coordinate] ?? 0;
  }

  /**
   * The value that the movement gives a coordinate in an ongoing hold or when every wish holds with
   * that already, and `null` otherwise. Going to its rest for such a wish would be a way that nothing asks for.
   */
  function standing(
    body: number,
    coordinate: number,
    rest: number,
    continuing: boolean,
  ): number | null {
    // With nothing open it is the pose that the movement and the targets before this one have led to.
    there ??=
      nearTarget(timed, pieces, { ...target, open: [], roots: [] }, written, written, solved, present,
        { before: known.before, read, wishes: here });
    if (!there.success) return null;
    const value: number | undefined = there.value.bodies.find(
      (one) => one.body === body,
    )?.values[coordinate];
    if (value === undefined || value === rest) return null;
    if (continuing) return value;
    if (!asking) {
      asking = new Map();
      for (const index of active)
        for (const one of reads.statements[index]!.may) {
          let joints = asking.get(one.body);
          if (!joints) asking.set(one.body, joints = new Map());
          for (const axis of one.coordinates) {
            const rows = joints.get(axis);
            if (!rows) joints.set(axis, [index]);
            else if (rows.at(-1) !== index) rows.push(index);
          }
        }
    }
    const own = asking.get(body)?.get(coordinate);
    return own && own.every(holds) && !isAnswered(body, coordinate, there.value)
      ? value
      : null;
  }

  /** Whether an earlier target took a coordinate from its rest for all that is asked now, and all of it stands as then. */
  function isAnswered(
    body: number,
    coordinate: number,
    now: IAutoMovieResolvedPose,
  ): boolean {
    for (const { reported, starts, knot: { asked, pose } } of known.answers(body, coordinate, second)) {
      if (reported || starts(body, coordinate) !== "rest") continue;
      const part: IAutoMovieResolvedPart | undefined = asked.find((
        { unknowns },
      ) =>
        unknowns.some((one) => one.body === body && one.coordinates.includes(coordinate)));
      if (part === undefined) continue;
      let same: boolean | undefined = answers.get(part);
      if (same === undefined) {
        const numbers: readonly number[] = Array.from(part.statements);
        const read: ReadonlySet<number> = new Set(numbers.flatMap((index) => reads.statements[index]!.unknowns.map((
          one,
        ) => one.body)));
        same = numbers.every((index) => active.includes(index)) &&
          active.every((index) => numbers.includes(index) || !sharesUnknown(reads.statements[index]!.unknowns, part.unknowns)) &&
          isSamePose(staging, { bodies: now.bodies.filter((one) => read.has(one.body)) }, pose);
        answers.set(part, same);
      }
      if (same) return true;
    }
    return false;
  }

  /** Whether a wish holds with the pose of the movement there. The joints of one that is not judged begin at their rest. */
  function holds(index: number): boolean {
    let known: boolean | undefined = held.get(index);
    if (known === undefined) {
      known = staging.statements[index]!.statement.type === "goal" && there!.success &&
        isGoalMet(timed, pieces, index, there!.value, second);
      held.set(index, known);
    }
    return known;
  }
}

/** The nearest moment in the same hold that asks for a posture of the held chain. */
function adjoiningPosture(
  { staging, reads, schedule: { seconds, phases } }: ITimed,
  { second, statements, open }: ITarget,
  activity: ReturnType<typeof prepareActivity>,
): {
  readonly second: number;
  readonly chains: ReadonlyMap<number, ReadonlySet<number>>;
  readonly holds: readonly { number: number; body: number; coordinates: Int32Array }[];
  readonly present: Int32Array;
  readonly wishes: ReturnType<typeof wishesAt>;
} | null {
  const first: boolean = second === seconds[0];
  if (!first && second !== seconds[1]) return null;
  const holds: readonly number[] = statements.filter(
    (number) => staging.statements[number]!.statement.type === "relation",
  );
  if (holds.length === 0) return null;
  let at: number = first ? Infinity : -Infinity;
  for (const time of seconds)
    if (first ? second < time && time < at : at < time && time < second)
      at = time;
  if (
    !phases.some(({ interval }) => interval.start <= Math.min(at, second) && Math.max(at, second) <= interval.end)
  )
    return null;
  for (const number of statements) {
    const { start, end } = statementInterval(staging, seconds, number);
    if (at < start || end < at) return null;
  }
  const present = activity.at(at);
  const wishes = wishesAt(staging, seconds, at, activity, present);
  const chains = new Map<number, Set<number>>();
  const shared: { number: number; body: number; coordinates: Int32Array }[] = [];
  for (const number of holds)
    for (const one of reads.statements[number]!.may) {
      const { body } = one;
      const coordinates = one.coordinates.filter((axis) =>
        open.some((part) => part.body === body && part.coordinates.includes(axis)));
      if (!coordinates.some((axis) => wishes.value(body, axis) !== null)) continue;
      shared.push({ number, body, coordinates });
      const chain = chains.get(body) ?? new Set<number>();
      for (const axis of coordinates) chain.add(axis);
      chains.set(body, chain);
    }
  return shared.length ? { second: at, chains, holds: shared, wishes, present } : null;
}

/** Turn a pose by what was added to another one, so that a later solve does not turn it back. */
function turnAlong(
  near: IAutoMovieResolvedPose,
  from: IAutoMovieResolvedPose,
  to: IAutoMovieResolvedPose,
): IAutoMovieResolvedPose {
  return {
    bodies: near.bodies.map((one): IAutoMovieResolvedPose.IBody => {
      const [before, after] = [from, to].map(({ bodies }) =>
        bodies.find(({ body }) => body === one.body),
      );
      if (before === undefined || after === undefined || before === after)
        return one;
      return {
        ...one,
        values: one.values.map(
          (value, coordinate) => value + after.values[coordinate]! - before.values[coordinate]!,
        ),
      };
    }),
  };
}

function isMissed(
  { parts }: ISolvedKnot,
  statements: readonly number[],
): boolean {
  return parts.some(({ answers }) =>
    answers.some(
      ({ statement, outcome }) => statements.includes(statement) && outcome.type !== "met",
    ),
  );
}
