import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IRollingPlan } from "../contact-resting/IRollingPlan";
import { layRolling } from "../contact-resting/layRolling";
import type { IAddedLayer } from "../frame-adding/IAddedLayer";
import { layAdded } from "../frame-adding/layAdded";
import { endReleases } from "../joint-keeping/endReleases";
import { holdLocks } from "../joint-keeping/holdLocks";
import { keepLed } from "../joint-keeping/keepLed";
import { keepLocks } from "../joint-keeping/keepLocks";
import { keepRanges } from "../joint-keeping/keepRanges";
import { keepSwings } from "../joint-keeping/keepSwings";
import { layJoints } from "../loose-running/layJoints";
import { cutPieces } from "../piece-joining/cutPieces";
import { isSameList } from "../piece-joining/isSameList";
import { layRuns } from "../piece-joining/layRuns";
import { standParted } from "../piece-joining/standParted";
import { carryRoots } from "../root-carrying/carryRoots";
import { keepHolders } from "../root-carrying/keepHolders";
import type { IMadeMovement } from "./IMadeMovement";
import type { IMovement } from "./IMovement";
import type { ITimed } from "./ITimed";
import { foldAll } from "./foldAll";
import { layByBody } from "./layByBody";
import { overlayAdded } from "./overlayAdded";

/**
 * Put what is stated and what was solved together as it is played.
 *
 * The joints come first, because a held thing hangs on those of its holder, and what is locked stands
 * at the value to which all of this has led it. What a coupling leads follows its leaders there. Then each
 * root gets its place and its own correction, and the places at a change of holder are made
 * one. Last comes what rolls, because it follows from the finished ways of both sides.
 *
 * What a run of loose things has moved takes the place of all this over its seconds. Its joints lie there
 * before anything hangs on them, and its roots before and behind the seams of the holders, so that who
 * takes a body over meets it where the run has left it. Behind a release the body goes back to its
 * statements from there.
 *
 * It is the one place that lays the additions, between what is stated and what was solved. So who
 * writes a new stated curve has to know of none.
 *
 * It costs what has changed. Each part remembers what it was made from, by the
 * identity of the curves. A body from which nothing is made otherwise keeps its
 * curves, and a root is placed again only where it, what bears it or what it
 * follows moves otherwise in that time.
 *
 * @param movement What is put together, with the parts of an earlier movement in
 *   `made`. They count only at the same staging and seconds.
 */
export function playMovement(
  timed: ITimed,
  movement: Omit<IMovement, "pieces" | "slips">,
): IAutoMovieStagingResult<IMovement> {
  const { staging } = timed;
  const of: readonly unknown[] = [
    staging, timed.schedule, timed.reads, timed.demand, timed.opened, timed.ways, timed.holders,
  ];
  const made: IMadeMovement | undefined =
    movement.made !== undefined && isSameList(movement.made.of, of)
      ? movement.made
      : undefined;
  const added: IAddedLayer = layAdded(
    timed,
    movement.stated,
    movement.added,
    movement,
  );
  const solved: readonly IAutoMovieResolvedPieces[] = [
    ...movement.corrections,
    ...movement.raised,
  ];
  const inner: IAutoMovieResolvedPieces[] = [];
  const outer: IAutoMovieResolvedPieces[] = [];
  for (const one of solved) {
    if (one.place === null) inner.push(one);
    else if (one.coordinates.some((curve) => curve !== null)) {
      inner.push({ ...one, holder: -1, place: null, attitude: null });
      outer.push({ ...one, coordinates: one.coordinates.map(() => null) });
    } else outer.push(one);
  }
  const moved: readonly IAutoMovieResolvedPieces[] = movement.runs.flatMap(
    ({ run }) => run.pieces,
  );
  const free: readonly IAutoMovieResolvedPieces[] = moved.filter(
    (one) => one.place !== null,
  );

  let beforeStops: Map<number, ReadonlyMap<number, IAutoMovieStagedCurve>> | undefined =
    made?.beforeStops === undefined ? undefined : new Map(made.beforeStops);
  const joints: IAutoMovieStagingResult<IMadeMovement.IParts> = layByBody(
    listInputs(movement.stated, added.pieces, inner, moved),
    made?.joints,
    (bodies) => {
      const folded: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = foldAll(
        timed,
        only(overlayAdded(movement.stated, added), bodies),
        only(inner, bodies),
      );
      if (!folded.success) return folded;
      // Only bodies whose joint inputs changed need a new reference for later corrections.
      if (beforeStops !== undefined)
        for (const body of bodies) beforeStops.delete(body);
      // A joint that one stop has braked before keeps the curve from before that one.
      const remember = (body: number, curves: ReadonlyMap<number, IAutoMovieStagedCurve>): void =>
        void (beforeStops ??= new Map()).set(body, new Map([...curves, ...(beforeStops.get(body) ?? [])]));
      const stood: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = keepLocks(
        timed,
        keepSwings(timed, keepRanges(timed, folded.value, remember), inner, remember),
      );
      return stood.success
        ? endReleases(
            timed,
            layJoints(standParted(staging, keepLed(timed, stood.value, remember)), movement.runs),
            movement.runs,
            false,
          )
        : stood;
    },
  );
  if (!joints.success) return joints;
  const carried: ReturnType<typeof carryRoots> = carryRoots(
    timed,
    listPieces(joints.value),
    movement.led,
    made?.carried,
    movement.resumed,
  );
  if (!carried.success) return carried;
  const outerForRooted: readonly IAutoMovieResolvedPieces[] = stripResumedOuter(
    outer,
    carried.value.sections,
  );
  const rooted: IAutoMovieStagingResult<IMadeMovement.IParts> = layByBody(
    listInputs(carried.value.pieces, outerForRooted, free),
    made?.rooted,
    (bodies) => {
      const folded: IAutoMovieStagingResult<readonly IAutoMovieResolvedPieces[]> = foldAll(
        timed,
        only(carried.value.pieces, bodies),
        only(outerForRooted, bodies),
      );
      return folded.success
        ? { success: true, value: layRuns(folded.value, [{ pieces: free }]) }
        : folded;
    },
  );
  if (!rooted.success) return rooted;
  const kept: ReturnType<typeof keepHolders> = keepHolders(
    timed,
    listPieces(rooted.value),
    movement.led,
    made?.kept,
  );
  if (!kept.success) return kept;
  const laid: IAutoMovieStagingResult<IMadeMovement.IParts> = layByBody(
    listInputs(kept.value.pieces, free),
    made?.laid,
    (bodies) =>
      endReleases(
        timed,
        layRuns(only(kept.value.pieces, bodies), [{ pieces: free }]),
        movement.runs,
        true,
      ),
  );
  if (!laid.success) return laid;
  const rolled: ReturnType<typeof layRolling> = layRolling(
    timed,
    listPieces(laid.value),
    handOver(timed.rolling, movement),
    made?.rolled,
  );
  if (!rolled.success) return rolled;
  const pieces: readonly IAutoMovieResolvedPieces[] =
    movement.resumed === undefined || timed.begin === 0
      ? rolled.value.pieces
      : keepFinished(movement.resumed, rolled.value.pieces, timed.schedule.seconds[timed.begin]!);
  return {
    success: true,
    value: {
      ...movement,
      added,
      pieces,
      locks: holdLocks(timed, pieces),
      slips: rolled.value.findings,
      made: {
        of,
        joints: joints.value,
        ...(beforeStops?.size ? { beforeStops } : {}),
        carried: carried.value,
        rooted: rooted.value,
        kept: kept.value,
        laid: laid.value,
        rolled: rolled.value,
      },
    },
  };
}

/**
 * Keep the played curves up to the decision that began this leg.
 *
 * A joint stop depends on the extrema of its whole cubic. Folding a shortened
 * cubic can move that stop even before the cut. The next mass and holder must
 * read the same incoming pose and velocity that the earlier leg played.
 */
function keepFinished(
  resumed: readonly IAutoMovieResolvedPieces[],
  played: readonly IAutoMovieResolvedPieces[],
  second: number,
): readonly IAutoMovieResolvedPieces[] {
  const earlier: Map<number, IAutoMovieResolvedPieces[]> = new Map();
  for (const piece of resumed) {
    if (piece.interval.end > second) continue;
    const list = earlier.get(piece.body);
    if (list === undefined) earlier.set(piece.body, [piece]);
    else list.push(piece);
  }
  // Only bodies cut at this decision begin again. Others retain their whole way.
  for (const [body, list] of earlier)
    if (list.at(-1)!.interval.end !== second) earlier.delete(body);
  if (earlier.size === 0) return played;
  const pieces: IAutoMovieResolvedPieces[] = [];
  for (const piece of played) {
    const front = earlier.get(piece.body);
    const { start, end } = piece.interval;
    if (front === undefined || start >= second) pieces.push(piece);
    else {
      if (start === front[0]!.interval.start) pieces.push(...front);
      if (end > second) pieces.push(cutPieces(piece, { start: second, end }));
    }
  }
  return pieces;
}

/** What the curves of each body are made from, one list after the other, in a single O(P) pass. */
function listInputs(
  below: readonly IAutoMovieResolvedPieces[],
  ...above: readonly (readonly IAutoMovieResolvedPieces[])[]
): ReadonlyMap<number, readonly unknown[]> {
  const buckets: Map<number, unknown[]> = new Map();
  for (let i: number = 0; i < below.length; ++i) {
    const piece: IAutoMovieResolvedPieces = below[i]!;
    let list: unknown[] | undefined = buckets.get(piece.body);
    if (list === undefined) {
      list = [];
      buckets.set(piece.body, list);
    }
    list.push(piece);
  }
  for (const list of buckets.values()) list.push(null);
  for (let a: number = 0; a < above.length; ++a) {
    const layer: readonly IAutoMovieResolvedPieces[] = above[a]!;
    for (let i: number = 0; i < layer.length; ++i) {
      const piece: IAutoMovieResolvedPieces = layer[i]!;
      buckets.get(piece.body)?.push(piece);
    }
    // Else a thing at the end of one list would count as the first of the next.
    for (const list of buckets.values()) list.push(null);
  }
  return buckets;
}

function listPieces(
  parts: IMadeMovement.IParts,
): readonly IAutoMovieResolvedPieces[] {
  return [...parts.values()].flatMap(({ pieces }) => pieces);
}

function only(
  pieces: readonly IAutoMovieResolvedPieces[],
  bodies: ReadonlySet<number>,
): readonly IAutoMovieResolvedPieces[] {
  return pieces.filter(({ body }) => bodies.has(body));
}

/**
 * Drop or trim root corrections over intervals already restored verbatim from `resumed`
 * post-correction pieces, so a resumed leg never folds prior root corrections twice.
 */
function stripResumedOuter(
  outer: readonly IAutoMovieResolvedPieces[],
  sections: readonly IMadeMovement.ISection[],
): readonly IAutoMovieResolvedPieces[] {
  if (outer.length === 0) return outer;
  const resumedByBody: Map<number, IAutoMovieMotionInterval[]> = new Map();
  for (let i: number = 0; i < sections.length; ++i) {
    const entry: IMadeMovement.ISection = sections[i]!;
    if (entry.resumed !== true) continue;
    const { body, interval } = entry.section;
    let list: IAutoMovieMotionInterval[] | undefined = resumedByBody.get(body);
    if (list === undefined) {
      list = [];
      resumedByBody.set(body, list);
    }
    list.push(interval);
  }
  if (resumedByBody.size === 0) return outer;
  const result: IAutoMovieResolvedPieces[] = [];
  for (let i: number = 0; i < outer.length; ++i) {
    const piece: IAutoMovieResolvedPieces = outer[i]!;
    const covered: readonly IAutoMovieMotionInterval[] | undefined =
      resumedByBody.get(piece.body);
    if (covered === undefined) {
      result.push(piece);
      continue;
    }
    let remaining: IAutoMovieMotionInterval[] = [piece.interval];
    for (let j: number = 0; j < covered.length && remaining.length > 0; ++j) {
      const cut: IAutoMovieMotionInterval = covered[j]!;
      const next: IAutoMovieMotionInterval[] = [];
      for (let k: number = 0; k < remaining.length; ++k) {
        const span: IAutoMovieMotionInterval = remaining[k]!;
        if (cut.end <= span.start || span.end <= cut.start) next.push(span);
        else {
          if (span.start < cut.start)
            next.push({ start: span.start, end: cut.start });
          if (cut.end < span.end)
            next.push({ start: cut.end, end: span.end });
        }
      }
      remaining = next;
    }
    if (
      remaining.length === 1 &&
      remaining[0]!.start === piece.interval.start &&
      remaining[0]!.end === piece.interval.end
    )
      result.push(piece);
    else
      for (let k: number = 0; k < remaining.length; ++k)
        result.push(cutPieces(piece, remaining[k]!));
  }
  return result;
}

/**
 * Let a mass, or a way to a target, take over what rolling has moved.
 *
 * Their curves begin at what is there, rolling included, so nothing of it may lie on them again.
 */
function handOver(
  plan: IRollingPlan,
  { led, taken }: Pick<IMovement, "led" | "taken">,
): IRollingPlan {
  if (plan.layers.length === 0) return plan;
  return {
    ...plan,
    layers: plan.layers.map((layer): IRollingPlan.ILayer => {
      const begin: number = Math.min(
        Infinity,
        ...layer.leads.filter(({ shifts, turns }) => shifts || turns).map((
          { interval },
        ) => interval.start),
      );
      return {
        ...layer,
        taken: [
          ...layer.taken,
          ...led.flatMap(({ body, interval: { start } }) => (body === layer.body && start > begin ? [{ coordinate: -1, second: start }] : [])),
          ...taken.flatMap(({ body, coordinate, second }) =>
            body === layer.body && layer.leads.some(({ coordinates }) => coordinates.includes(coordinate)) ? [{ coordinate, second }] : [],
          ),
        ],
      };
    }),
  };
}
