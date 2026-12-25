import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { activeAt } from "../frame-moving/activeAt";
import { readPose } from "../frame-moving/readPose";
import type { ITimed } from "../leg-solving/ITimed";
import { countsOnSide } from "../schedule-setting/countsOnSide";
import { statementInterval } from "../schedule-setting/statementInterval";
import type { ISolvedKnot } from "../span-correcting/ISolvedKnot";
import { strikeBodies } from "../strike-resolving/strikeBodies";
import { solveSecond } from "./solveSecond";

/**
 * Give a solved second a rate for each of its sides, where one rate cannot serve both.
 *
 * The pose is one: it serves what ends there and what begins there. Its rate serves both as well,
 * as long as they can agree. So a foot is set down at rest and a hand takes a moving thing at the
 * speed of that. Only where something is met or let go may the speed of a body change at once.
 * There each side is asked by itself, and the rate goes from the common one no farther than that
 * side needs: a blow arrives with its stated speed and stands behind it.
 *
 * A rate that jumps in the movement below jumps by as much here, so a correction smooths no blow
 * that was played already.
 *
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
  },
  knot: ISolvedKnot,
): IAutoMovieStagingResult<ISolvedKnot> {
  const { passes, staging, schedule: { seconds } } = timed;
  const { second } = knot;
  // The first and the last second have one side each.
  if (second === seconds[0] || second === seconds[1])
    return { success: true, value: knot };
  const read = (
    side: AutoMovieCompilerSide,
  ): IAutoMovieStagingResult<IAutoMovieResolvedPose> =>
    readPose({
      passes,
      staging,
      pieces: props.pieces,
      bodies: knot.pose.bodies.map(({ body }) => body),
      second,
      side,
    });
  const below: IAutoMovieStagingResult<IAutoMovieResolvedPose> = read("left");
  if (!below.success) return below;
  const behind: IAutoMovieStagingResult<IAutoMovieResolvedPose> = read("right");
  if (!behind.success) return behind;
  const before: IAutoMovieResolvedPose = addJump(
    knot.pose,
    below.value,
    behind.value,
  );

  const active: readonly number[] = Array.from(
    activeAt(staging, seconds, second),
  );
  const [left, right] = (["left", "right"] as const).map((side) =>
    active.filter((one) => countsOnSide(timed, one, second, side)),
  );
  const struck: ReadonlySet<number> = strikeBodies(timed, second);
  const differ: boolean = left!.some((one) => !right!.includes(one)) &&
    right!.some((
    one,
  ) => !left!.includes(one));
  const isMet: boolean = (timed.touches ?? []).some(
    ({ relation }) => relation !== -1 && statementInterval(staging, seconds, relation).start === second,
  );
  if (struck.size === 0 || (!differ &&
    !isMet))
    return { success: true, value: before === knot.pose ? knot : { ...knot, before } };

  const rate = (
    near: IAutoMovieResolvedPose,
    side: AutoMovieCompilerSide,
  ): IAutoMovieStagingResult<IAutoMovieResolvedPose> => {
    const one: IAutoMovieStagingResult<ISolvedKnot> = solveSecond(timed, {
      ...props,
      unit: `${props.unit}/${side}`,
      second,
      near,
      stated: () => true,
      rated: side,
    });
    return one.success
      ? { success: true, value: takeRates(near, one.value.pose, struck) }
      : one;
  };
  const arrives: IAutoMovieStagingResult<IAutoMovieResolvedPose> = differ
    ? rate(before, "left")
    : { success: true, value: takeRates(knot.pose, below.value, struck) };
  if (!arrives.success) return arrives;
  const leaves: IAutoMovieStagingResult<IAutoMovieResolvedPose> = rate(
    knot.pose,
    "right",
  );
  if (!leaves.success) return leaves;
  return {
    success: true,
    value: { ...knot, pose: leaves.value, before: arrives.value },
  };
}

/** A pose with the rates that it has before the second, when the movement below changes its own there. */
function addJump(
  pose: IAutoMovieResolvedPose,
  left: IAutoMovieResolvedPose,
  right: IAutoMovieResolvedPose,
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
    if (
      [linear, angular].every(({ x, y, z }) => x === 0 && y === 0 && z === 0) && rates.every((
      rate,
      coordinate,
    ) => rate === one.rates![coordinate])
    )
      return one;
    jumps = true;
    return {
      ...one, rates,
      velocity: { linear: AutoMovieGeometryVector3.add(one.velocity.linear, linear), angular: AutoMovieGeometryVector3.add(one.velocity.angular, angular) },
    };
  });
  return jumps ? { bodies } : pose;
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
