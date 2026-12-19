/**
 * Keep what is read at the last two iterates, by the iterates' values.
 *
 * TrajOpt's `CollisionEvaluator::GetContactResultCached` keeps the contacts of
 * its last two iterates in a least-recently-used `trajopt_common::Cache` of
 * capacity 2, keyed by the hash of the variables' values, so the value and the
 * convexification of one iterate read its contacts once
 * (tesseract-robotics/trajopt 23335de0, BSD-2-Clause,
 * `trajopt/include/trajopt/collision_terms.hpp` `m_cache{ 2 }`,
 * `trajopt/src/collision_terms.cpp`, `trajopt_common/include/trajopt_common/cache.h`).
 * The owner that makes it holds it; a key is the iterate's values, compared
 * whole.
 *
 * @returns The value read at an iterate, made by `make` on a miss.
 */
export function prepareMotionIterateCache<Value>(): (
  x: readonly number[],
  make: () => Value,
) => Value {
  /** The kept iterates, the most recently used first. */
  const kept: IKept<Value>[] = [];
  return (x: readonly number[], make: () => Value): Value => {
    const index: number = kept.findIndex(
      ({ key }: IKept<Value>): boolean =>
        key.length === x.length &&
        key.every((value: number, i: number): boolean => value === x[i]),
    );
    if (index !== -1) {
      const hit: IKept<Value> = kept.splice(index, 1)[0]!;
      kept.unshift(hit);
      return hit.value;
    }
    const value: Value = make();
    kept.unshift({ key: [...x], value });
    if (kept.length > CAPACITY) kept.pop();
    return value;
  };
}

/** One kept iterate and its value. */
interface IKept<Value> {
  readonly key: readonly number[];
  readonly value: Value;
}

/** `CollisionEvaluator::m_cache`'s capacity. */
const CAPACITY: number = 2;
