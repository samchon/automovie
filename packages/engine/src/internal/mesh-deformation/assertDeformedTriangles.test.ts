import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { assertDeformedTriangles } from "./assertDeformedTriangles";

// The legacy host's refusal helper, inlined.
function throwsError(task: () => unknown, messageIncludes: string | readonly string[] = []): boolean {
  const fragments: readonly string[] = typeof messageIncludes === "string" ? [messageIncludes] : messageIncludes;
  try {
    task();
    return false;
  } catch (error) {
    return error instanceof Error && fragments.every((fragment: string): boolean => error.message.includes(fragment));
  }
}

// Ported from the legacy host geometry/meshDeformation.test.ts.
describe("assertDeformedTriangles", () => {
  test("admits huge finite cofactors and refuses an infinite one", (): void => {
    const slanted: number[] = [0, 0, 0, 0, 0, 1, 1, -1, 0];
    const large: number[] = [1.5e308, 0.6e308, 0, 0.6e308, 1.5e308, 0, 0, 0, 1];
    const unit: number[] = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    assertDeformedTriangles(
      slanted,
      slanted,
      [0, 1, 2],
      [large, large, large],
    );
    assert(
      throwsError(
        (): unknown =>
          assertDeformedTriangles(
            slanted,
            slanted,
            [0, 1, 2],
            [[Infinity, 0, 0, 0, 1, 0, 0, 0, 1], unit, unit],
          ),
        "triangle 0 cannot transport its source orientation through vertex 0",
      ),
      "infinite cofactor",
    );
  });
});
