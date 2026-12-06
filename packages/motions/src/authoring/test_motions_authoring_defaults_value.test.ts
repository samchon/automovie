import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanDefault,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanDefaults } from "./AutoMovieMotionHumanDefaults";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";

/**
 * Every default is stated with its basis, and a reading returns the entry's
 * value with the use that reports it (`AutoMovieMotionHumanDefaults.value`).
 *
 * Scenarios:
 *
 * 1. The table is total over the keys: each entry's key is its own, and each
 *    source names its citation, formula or missing measurement.
 * 2. Every unscaled key reads its entry's value, and its use carries that
 *    value, the entry's unit and source, not overridden.
 * 3. The body-scaled step length reads 0.41 times the body's stature on two
 *    bodies of different stature, and reports a derivation as its basis.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the table's totality, the plain reading and the body scaling.
 * @evidence contracts/development/testing.md#behavioral-verification Reads every key through the owner on stored bodies and compares the values and uses.
 * @evidence contracts/development/testing.md#independent-expectations The step length is checked against 0.41 times each body's own stature, the cited ratio, not against the owner's arithmetic.
 */
export async function test_motions_authoring_defaults_value(): Promise<void> {
  const keys: IAutoMovieMotionHumanDefault.Key[] = Object.keys(
    AutoMovieMotionHumanDefaults.ENTRIES,
  ) as IAutoMovieMotionHumanDefault.Key[];
  TestValidator.predicate(
    "every entry is its own key's and names its basis",
    keys.length > 0 &&
      keys.every((key: IAutoMovieMotionHumanDefault.Key): boolean => {
        const given: IAutoMovieMotionHumanDefault.IEntry =
          AutoMovieMotionHumanDefaults.ENTRIES[key];
        const source: IAutoMovieMotionHumanDefault.ISource = given.source;
        return (
          given.key === key &&
          (source.type === "cited"
            ? source.citation.trim() !== ""
            : source.type === "derived"
              ? source.formula.trim() !== ""
              : source.missing.trim() !== "")
        );
      }),
  );

  const average: IAutoMovieMotionHumanBody = await humanFixtureBody(
    "m-average",
  );
  const context = motionActionContext(average, {});
  TestValidator.predicate(
    "an unscaled key reads its entry with its use",
    keys
      .filter(
        (key: IAutoMovieMotionHumanDefault.Key): boolean =>
          AutoMovieMotionHumanDefaults.ENTRIES[key].scaling === undefined,
      )
      .every((key: IAutoMovieMotionHumanDefault.Key): boolean => {
        const given: IAutoMovieMotionHumanDefault.IEntry =
          AutoMovieMotionHumanDefaults.ENTRIES[key];
        const read: IAutoMovieMotionHumanDefault.IValued =
          AutoMovieMotionHumanDefaults.value(context, { key });
        return (
          JSON.stringify(read.value) === JSON.stringify(given.value) &&
          read.use.key === key &&
          JSON.stringify(read.use.value) === JSON.stringify(given.value) &&
          read.use.unit === given.unit &&
          read.use.source === given.source &&
          read.use.overridden === false
        );
      }),
  );

  for (const name of ["m-average", "f-small"] as const) {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody(name);
    const read: IAutoMovieMotionHumanDefault.IValued =
      AutoMovieMotionHumanDefaults.value(motionActionContext(body, {}), {
        key: "step.length",
      });
    TestValidator.predicate(
      `${name}: the step length is 0.41 times stature, derived`,
      typeof read.value === "number" &&
        Math.abs(read.value - 0.41 * body.measure.stature) <= 1e-12 &&
        read.use.source.type === "derived",
    );
  }
}
