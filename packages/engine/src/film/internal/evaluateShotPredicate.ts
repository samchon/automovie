import type { IAutoMovieShotContractSubjectReader } from "@automovie/interface";
import {
  IAutoMovieCompiledPredicateResult,
  IAutoMovieShotPredicate,
} from "@automovie/interface";
import { prepareMeasure } from "./measure";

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
 * @returns The reader of the predicate at a shot-local second.
 */
export function prepareEvaluateShotPredicate(
  reader: IAutoMovieShotContractSubjectReader,
  predicate: IAutoMovieShotPredicate,
): (t: number) => IAutoMovieCompiledPredicateResult {
  const { operator, value, tolerance } = predicate;
  const compare: (actual: number) => boolean = operator === "=="
    ? (actual) => Math.abs(actual - value) <= tolerance
    : operator === "<="
      ? prepareAtMost(value + tolerance)
      : prepareAtLeast(value - tolerance);
  let measureAt: ((t: number) => number) | undefined;
  try {
    measureAt = prepareMeasure(reader, predicate);
  } catch {
    measureAt = undefined;
  }
  return (t: number): IAutoMovieCompiledPredicateResult => {
    let actual: number | null = null;
    try {
      actual = measureAt?.(t) ?? null;
    } catch {
      actual = null;
    }
    return {
    predicate,
    actual,
      passed: actual !== null && compare(actual),
  };
  };
}

function prepareAtMost(limit: number): (actual: number) => boolean {
  return (actual) => actual <= limit;
}

function prepareAtLeast(limit: number): (actual: number) => boolean {
  return (actual) => actual >= limit;
}
