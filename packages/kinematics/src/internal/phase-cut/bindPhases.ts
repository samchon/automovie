import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedMoment,
  IAutoMovieResolvedSchedule,
  IAutoMovieResolvedStaging,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { AutoMovieKinematicsPhaseCut } from "../../services/AutoMovieKinematicsPhaseCut";

/**
 * Answer the cuts of one leg, and give the last one again where nothing that it reads has changed.
 *
 * Each setting of the times writes its staging anew, so the statements are compared and not the
 * staging. A leg goes on with its last setting, so no earlier one is kept.
 */
export function bindPhases(cut: Cut): Cut {
  let known: { readonly props: AutoMovieKinematicsPhaseCut.IProps; readonly answer: ReturnType<Cut> } | null = null;
  return (props) => {
    // A caller can set another time in the same numeric buffer. The answer
    // holds joined seconds, so it cannot double as the original input.
    // Omit `onBoundary` from the cached key so a reused cut never retains a prior callback.
    if (known === null || !isSame(known.props, props)) {
      const answer: ReturnType<Cut> = cut(props);
      const { onBoundary: _onBoundary, ...rest } = props;
      known = { props: { ...rest, seconds: props.seconds.slice() }, answer };
    }
    return known.answer;
  };
}

type Cut = typeof AutoMovieKinematicsPhaseCut.cut;

function isSame(
  one: AutoMovieKinematicsPhaseCut.IProps,
  other: AutoMovieKinematicsPhaseCut.IProps,
): boolean {
  const before: IAutoMovieResolvedStaging = one.staging;
  const after: IAutoMovieResolvedStaging = other.staging;
  return before.staging === after.staging &&
    isEach(one.seconds, other.seconds, isOne) &&
    isEach(one.missed, other.missed, isMiss) &&
    (before === after || (
      isEach(before.moments, after.moments, isMoment) &&
      isEach(before.bodies, after.bodies, isBody) &&
      isEach(before.statements, after.statements, isStated)
    ));
}

function isEach<Value>(
  some: ArrayLike<Value>,
  others: ArrayLike<Value>,
  is: (one: Value, other: Value) => boolean,
): boolean {
  if (some === others) return true;
  if (some.length !== others.length) return false;
  for (let index: number = 0; index < some.length; ++index)
    if (!is(some[index]!, others[index]!)) return false;
  return true;
}

function isOne(one: unknown, other: unknown): boolean {
  return Object.is(one, other);
}

function isMiss(
  one: IAutoMovieResolvedSchedule.IMiss,
  other: IAutoMovieResolvedSchedule.IMiss,
): boolean {
  return one === other || (
    Object.is(one.duration, other.duration) &&
    Object.is(one.by, other.by)
  );
}

function isMoment(
  one: IAutoMovieResolvedMoment,
  other: IAutoMovieResolvedMoment,
): boolean {
  return one === other || (
    Object.is(one.statement, other.statement) &&
    Object.is(one.side, other.side) &&
    Object.is(one.second, other.second) &&
    Object.is(one.between, other.between) &&
    Object.is(one.offsetTies, other.offsetTies) &&
    Object.is(one.shift, other.shift)
  );
}

type BodyWithPickup = IAutoMovieResolvedBody & { readonly pickup?: unknown };

function isBody(
  one: BodyWithPickup,
  other: BodyWithPickup,
): boolean {
  return one === other || (
    Object.is(one.id, other.id) &&
    Object.is(one.rig, other.rig) &&
    Object.is(one.fixed, other.fixed) &&
    Object.is(one.simulates, other.simulates) &&
    Object.is(one.fittings, other.fittings) &&
    Object.is(one.settles, other.settles) &&
    Object.is(one.layers, other.layers) &&
    Object.is(one.start, other.start) &&
    Object.is(one.from, other.from) &&
    Object.is(one.to, other.to) &&
    Object.is(one.pickup, other.pickup)
  );
}

/** Whether two statements say the same from and to the same moments. Only the cuts are written anew. */
function isStated(
  one: IAutoMovieResolvedStatement,
  other: IAutoMovieResolvedStatement,
): boolean {
  return one === other || (
    isEach(one.cuts, other.cuts, isOne) &&
    isEach(one.moments, other.moments, isOne) &&
    Object.is(one.address, other.address) &&
    Object.is(one.location, other.location) &&
    Object.is(one.materialFriction, other.materialFriction) &&
    Object.is(one.statement, other.statement) &&
    Object.is(one.from, other.from) &&
    Object.is(one.to, other.to) &&
    Object.is(one.continues, other.continues) &&
    Object.is(one.frames, other.frames) &&
    Object.is(one.bodies, other.bodies) &&
    Object.is(one.sets, other.sets) &&
    Object.is(one.statements, other.statements) &&
    Object.is(one.coordinates, other.coordinates) &&
    Object.is(one.rank, other.rank) &&
    Object.is(one.rests, other.rests)
  );
}
