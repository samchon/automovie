import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { meetByRoot } from "../contact-resting/meetByRoot";
import { readPose } from "../frame-moving/readPose";
import { liveBodiesOfFrame } from "../frame-owners/liveBodiesOfFrame";
import type { IStated } from "../joint-keeping/IStated";
import { restNear } from "../joint-keeping/restNear";
import type { ITimed } from "../leg-solving/ITimed";
import { findPieces } from "../pose-joining/findPieces";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import type { ITarget } from "./ITarget";
import { wishesAt } from "./wishesAt";

/**
 * Make the pose from which the pose of a target departs as little as it can.
 *
 * What no base ever stated rests, without turning back what it has turned, and everything else is
 * where the movement has it. So a coordinate
 * keeps the value at which it came to rest behind its base. A wish for a single coordinate and a key
 * put it at their value, or in the middle of the borders. A wish for a frame on a root puts that
 * root where the frame is met, in the directions that are asked. One that asks for a turn alone turns the
 * root about its own place. These are starts and no holds: a wish keeps its rank and gives way as before.
 *
 * @param pieces The movement with everything that is finished.
 * @param stated What the bases state that hold at the second.
 * @param known What a base states there or stated before.
 * @param placed The pieces with the starts of the roots at this second alone.
 * @param solved Every pose that is known, also those whose ways are not in `pieces` yet.
 */
export function nearTarget(
  timed: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  { second, open, roots }: ITarget,
  stated: IStated,
  known: IStated,
  solved: readonly ISolvedKnot[],
  placed: readonly IAutoMovieResolvedPieces[] = pieces,
  start?: {
    readonly before?: (at: number) => ISolvedKnot | undefined;
    readonly read?: () => ReturnType<typeof readPose>;
    readonly wishes?: ReturnType<typeof wishesAt>;
  },
): IAutoMovieStagingResult<IAutoMovieResolvedPose> {
  const { passes, staging, schedule } = timed;
  const side: AutoMovieCompilerSide = second === schedule.seconds[0]
    ? "right"
    : "left";
  let lookup: ReturnType<typeof findPieces.prepare> | undefined;
  const framePieces: ReturnType<typeof findPieces.prepare>["at"] = (body, at, from) =>
    (lookup ??= findPieces.prepare(pieces)).at(body, at, from);
  const there: IAutoMovieStagingResult<IAutoMovieResolvedPose> = start?.read?.() ?? readPose({
    passes,
    staging,
    pieces: placed,
    framePieces: placed === pieces ? framePieces : findPieces.prepare(placed).at,
    bodies: staging.bodies.keys(),
    second,
    side,
  });
  if (!there.success) return there;

  const wishes: ReturnType<typeof wishesAt> = start?.wishes ?? wishesAt(
    staging,
    schedule.seconds,
    second,
  );
  const last = start?.before ? start.before(second) : solved.reduce<ISolvedKnot | null>(
    (found, one) => (one.second < second && (found === null || found.second < one.second)
      ? one
      : found),
    null,
  );
  const previous = new Map(last?.pose.bodies.map(({ body, values }) => [body, values]));
  const moving = new Map<number, Set<number>>();
  for (const { body, coordinates } of open) {
    const own = moving.get(body) ?? new Set<number>();
    for (const coordinate of coordinates) own.add(coordinate);
    moving.set(body, own);
  }
  let pose: IAutoMovieResolvedPose = {
    bodies: there.value.bodies.map((one): IAutoMovieResolvedPose.IBody => {
      const values: Float64Array = one.values.slice();
      const { rig } = staging.bodies[one.body]!;
      const before = previous.get(one.body) ?? one.values;
      const own = moving.get(one.body);
      // Earlier targets of this pass have a pose but no curves yet. Where this target
      // leaves a joint alone it keeps that pose until a curve takes over.
      if (before !== one.values) {
        const curves = framePieces(one.body, second, side)?.coordinates;
        for (let index: number = 0; index < values.length; ++index)
          if (
            before[index] !== values[index] &&
            curves?.[index] === null &&
            !known(one.body, index) &&
            !own?.has(index)
          )
            values[index] = before[index]!;
      }
      if (own)
        for (const coordinate of own)
          if (!stated(one.body, coordinate))
            values[coordinate] =
              wishes.value(one.body, coordinate) ??
              (known(one.body, coordinate) ? one.values[coordinate]! : restNear(rig, coordinate, before[coordinate]!));
      return { ...one, values, velocity: null, rates: null };
    }),
  };

  // The strongest wish comes last, so it has the last word on a direction that several ask for.
  for (const body of roots)
    for (let index: number = wishes.ordered.length - 1; index >= 0; --index) {
      const wish = wishes.ordered[index]!;
      const { statement, frames } = wish;
      const own = frames[1];
      if (
        statement.type !== "goal" ||
        statement.aim.type !== "frame" ||
        own?.type !== "fixed" ||
        own.body !== body ||
        own.link !== 0 ||
        liveBodiesOfFrame(frames[0]!, schedule.seconds, second, true).includes(body)
      ) continue;
      const met: IAutoMovieStagingResult<IAutoMovieResolvedPose> = meetByRoot(
        timed,
        pieces,
        pose,
        second,
        wish,
        body,
      );
      if (!met.success) return met;
      const { hold } = statement.aim;
      const turnsOnly: boolean = hold?.x?.type === "open" &&
        hold.y?.type === "open" &&
        hold.z?.type === "open";
      const { bodies } = pose;
      pose = turnsOnly
        ? { bodies: met.value.bodies.map((one, index) => (one.body === body
            ? { ...one, root: { ...one.root, position: bodies[index]!.root.position } }
            : one)) }
        : met.value;
    }
  return { success: true, value: pose };
}
