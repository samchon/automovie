import type {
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
    if (known === null || !isSame(known.props, props))
      known =
        { props: { ...props, seconds: props.seconds.slice() }, answer: cut(props) };
    return known.answer;
  };
}

type Cut = typeof AutoMovieKinematicsPhaseCut.cut;

function isSame(
  one: AutoMovieKinematicsPhaseCut.IProps,
  other: AutoMovieKinematicsPhaseCut.IProps,
): boolean {
  const [before, after]: readonly [IAutoMovieResolvedStaging, IAutoMovieResolvedStaging] = [
    one.staging,
    other.staging,
  ];
  return before.staging === after.staging &&
    isEach(one.seconds, other.seconds, isOne) &&
    isEach(one.missed, other.missed, isAlike) &&
    isEach(before.moments, after.moments, isAlike) &&
    isEach(before.bodies, after.bodies, isAlike) &&
    isEach(before.statements, after.statements, isStated);
}

function isEach<Value>(
  some: ArrayLike<Value>,
  others: ArrayLike<Value>,
  is: (one: Value, other: Value) => boolean,
): boolean {
  if (some.length !== others.length) return false;
  for (let index: number = 0; index < some.length; ++index)
    if (!is(some[index]!, others[index]!)) return false;
  return true;
}

function isOne(one: unknown, other: unknown): boolean {
  return Object.is(one, other);
}

/** Whether two records hold the same values. */
function isAlike(one: object, other: object): boolean {
  if (one === other) return true;
  const [before, after]: readonly [object, object] = [one, other];
  const names: readonly string[] = Object.keys(before);
  return names.length === Object.keys(after).length &&
    names.every((name): boolean => Object.hasOwn(after, name) && Object.is(before[name as keyof object], after[name as keyof object]));
}

/** Whether two statements say the same from and to the same moments. Only the cuts are written anew. */
function isStated(
  one: IAutoMovieResolvedStatement,
  other: IAutoMovieResolvedStatement,
): boolean {
  return one === other || (
    isEach(one.cuts, other.cuts, isOne) &&
    isEach(one.moments, other.moments, isOne) &&
    isAlike({ ...one, cuts: null, moments: null }, { ...other, cuts: null, moments: null })
  );
}
