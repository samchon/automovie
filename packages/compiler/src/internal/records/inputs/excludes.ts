/**
 * Tell whether two rows never stand together, by the conditions that they state.
 *
 * A condition is one test, an `option` on an `axis`, or a list of tests that all have to
 * hold. One option of an axis is chosen, so two rows exclude each other where they ask for
 * different options of one axis. A row without a condition always stands.
 */
export function excludes(left: unknown, right: unknown): boolean {
  const others: readonly ITest[] = testsOf(right);
  return testsOf(left).some(({ axis, option }) =>
    others.some((other) => other.axis === axis && other.option !== option),
  );
}

interface ITest {
  readonly axis: string;
  readonly option: string;
}

function testsOf(condition: unknown): readonly ITest[] {
  const tests: readonly unknown[] = Array.isArray(condition)
    ? condition
    : [condition];
  return tests.filter((test): test is ITest =>
    test !== null && typeof test === "object"
      && "axis" in test && typeof test.axis === "string"
      && "option" in test && typeof test.option === "string",
  );
}
