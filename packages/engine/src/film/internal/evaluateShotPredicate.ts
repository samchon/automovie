import type { IAutoMovieShotContractSubjectReader } from "@automovie/interface";
import {
  IAutoMovieCompiledPredicateResult,
  IAutoMovieShotPredicate,
} from "@automovie/interface";
import { measure } from "./measure";

/**
 * Measure one typed shot-contract predicate in the compiled artifacts at a
 * shot-local second and compare it with its declared value.
 *
 * A `joint-angle` predicate reads the actor's sampled pose: the joint's angle
 * on the named axis, or zero when the pose leaves that joint at rest. A
 * `position` predicate reads one world coordinate of its selector, and a
 * `distance` predicate the Euclidean distance in metres between two
 * selectors. `==` passes within `tolerance` either way, `<=` passes up to
 * `value + tolerance`, and `>=` from `value - tolerance`.
 *
 * A reference the reader cannot resolve, such as an absent node, a rig
 * without the named bone, an uncompiled motion, an absent landmark or an
 * uncompiled formation, records `actual: null` and fails. Any exception
 * during measurement becomes that same failed null result; missing-reference
 * errors are not distinguished from unexpected sampling errors here, so this
 * record alone cannot diagnose the underlying exception. Predicate values,
 * operators and tolerances are caller-admitted data.
 *
 * @param reader The subject reader of the grading call.
 * @param predicate The contract predicate to measure.
 * @param time Shot-local seconds to measure at.
 * @returns The predicate, the measured scalar or `null`, and whether it
 *   passed.
 */
export function evaluateShotPredicate(
  reader: IAutoMovieShotContractSubjectReader,
  predicate: IAutoMovieShotPredicate,
  time: number,
): IAutoMovieCompiledPredicateResult {
  let actual: number | null = null;
  try {
    actual = measure(reader, predicate, time);
  } catch {
    actual = null;
  }
  return {
    predicate,
    actual,
    passed:
      actual !== null &&
      (predicate.operator === "=="
        ? Math.abs(actual - predicate.value) <= predicate.tolerance
        : predicate.operator === "<="
          ? actual <= predicate.value + predicate.tolerance
          : actual >= predicate.value - predicate.tolerance),
  };
}
